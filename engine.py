"""Generate browser reports from a synthetic market and trade ledger."""

import json
import math
import random
from statistics import mean, stdev
from pathlib import Path


def metrics(r: list[float]) -> dict:
    equity = peak = 1.0
    curve, dd = [100.0], [0.0]
    for x in r:
        equity *= 1 + x
        peak = max(peak, equity)
        curve.append(100 * equity)
        dd.append(100 * (equity / peak - 1))
    downside = math.sqrt(mean(min(0, x) ** 2 for x in r))
    loss = -sum(min(0, x) for x in r)
    scale = mean(r) * math.sqrt(252)
    return dict(
        total=curve[-1] - 100,
        sharpe=scale / stdev(r) if stdev(r) else None,
        sortino=scale / downside if downside else None,
        draw=min(dd),
        factor=sum(max(0, x) for x in r) / loss if loss else None,
        curve=curve,
        dd=dd,
    )


def sample(seed: int = 41, drift: float = 0.002) -> list[dict]:
    rng = random.Random(seed)
    rows, price = [], 100.0
    for i in range(220):
        close = price * (1 + rng.gauss(drift * math.sin(i / 20), 0.012))
        rows.append(
            dict(
                day=i,
                open=price,
                close=close,
                low=min(price, close) * 0.999,
                high=max(price, close) * 1.001,
            )
        )
        price = close
    return rows


def inspect(t: dict, bar: dict) -> list[str]:
    return [
        name
        for name, bad in [
            ("Look-ahead · signal after entry", t["signal"] >= bar["day"]),
            ("Leakage · training includes test day", t["train_end"] >= bar["day"]),
            (
                "Impossible entry · outside bar",
                not bar["low"] <= t["fill"] <= bar["high"],
            ),
            ("Zero fee · verify costs", t["fee"] == 0),
        ]
        if bad
    ]


def report(rows: list[dict], dirty: bool, fee: int, fast: bool = False) -> dict:
    windows = [2, 5, 10, 20]

    def trial(i: int, k: int) -> float:
        b = rows[i]
        return (
            b["close"] / b["open"] - 1 - fee / 10000
            if rows[i - 1]["close"] > rows[i - k]["open"]
            else 0.0
        )

    def run(start, end, k):
        return [trial(i, k) for i in range(start, end)]

    folds, held, ledger, reported = [], [], [], []
    for start in range(80, 221 - 20, 20):
        k = max(windows, key=lambda w: sum(run(start - 60, start, w)))
        block = run(start, start + 20, k)
        folds.append([start, k, metrics(block)["total"]])
        held.extend(block)
        for i in range(start, start + 20):
            b = rows[i]
            active = (
                b["close"] > b["open"]
                if dirty
                else rows[i - 1]["close"] > rows[i - k]["open"]
            )
            if active:
                t = dict(
                    day=i,
                    signal=i if dirty else i - 1,
                    train_end=start - 1 + 20 * dirty,
                    fill=b["open"] if not dirty or i % 7 else b["low"] * 0.99,
                    fee=0 if dirty else fee,
                )
                t["issues"] = inspect(t, b)
                ledger.append(t)
                reported.append(b["close"] / t["fill"] - 1 - t["fee"] / 10000)
            else:
                reported.append(0.0)
    if fast:
        return metrics(held)
    rng = random.Random(57)
    boot = sorted(
        100 * (math.prod(1 + x for x in rng.choices(held, k=len(held))) - 1)
        for _ in range(500)
    )
    # Hold trade dates and fills fixed to isolate the fee effect.
    fixed = []
    for bp in (0, 5, 15, 30):
        wealth = math.prod(
            rows[t["day"]]["close"] / t["fill"] - bp / 10000 for t in ledger
        )
        fixed.append([bp, 100 * (wealth - 1)])
    return dict(
        fixed=fixed,
        audit=metrics(held),
        claimed=metrics(reported),
        trades=ledger,
        bootstrap=[boot[i] for i in (24, 249, 474)],
        folds=folds,
        sensitivity=[[w, metrics(run(80, 220, w))["total"]] for w in windows],
    )


def replication(fee: int, drift: float, count: int = 100) -> dict:
    results = []
    for seed in range(1000, 1000 + count):
        rows = sample(seed, drift)
        strategy = report(rows, False, fee, True)["total"]
        hold = 100 * (rows[-1]["close"] / rows[80]["open"] - 1 - fee / 10000)
        results.append([seed, strategy, hold])
    return {
        "runs": results,
        "positive": sum(a > 0 for _, a, b in results),
        "ahead": sum(a > b for _, a, b in results),
    }


if __name__ == "__main__":
    market = sample()
    Path("docs/sample.js").write_text(
        "const data="
        + json.dumps(
            dict(
                market=market,
                replicas=[
                    [replication(f, d) for f in (0, 5, 15, 30)]
                    for d in (0.002, 0, -0.002)
                ],
                reports=[
                    report(market, d, c) for d in (False, True) for c in (0, 5, 15, 30)
                ],
            )
        )
    )
