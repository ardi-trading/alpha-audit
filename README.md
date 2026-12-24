# AlphaAudit

Backtest reliability inspector. Separate reported performance from evidence that survives chronological validation.

[Open in browser](https://ardi-trading.github.io/alpha-audit/) · [Portfolio](https://ardi-trading.github.io/quant-portfolio/)

![Desktop demonstration](preview.png)

## Desk case study

Separate reported performance from evidence that survives chronological validation. A desk can use the following exercise to challenge assumptions before committing capital.

Compare contaminated and clean trades. Raise friction and inspect the selected windows and held-out returns.

Daily synthetic closes, 252 sessions, zero hurdle, sample volatility and full-series downside RMS. Long or cash momentum enters at the next session open and exits at close. Each trade pays round-trip basis points. Select on the prior 60 sessions and freeze for 20. Single-day resampling ignores dependence. Flags depend on supplied timestamps and bar bounds. Parameter dispersion is a warning only.

## Extended experiment

The independent rule is refit on 100 seeded paths per market setting and fee. The same random draws allow paired comparisons across drifts. Reversing the cycle reverses its phase. The original ledger remains unchanged. Each simulation has 80 warm-up days and 140 test days.

## What to look for

The submitted ledger and the independent momentum rule use different trade dates in the contaminated example. Compare the fixed trades table to isolate transaction costs. It compounds close divided by fill minus the round-trip fee on each active day. Zero fees call for review. They do not establish fraud. The engine uses prior closes for decisions and assumes execution at the next open.

## Architecture and verification

Run from the repository root with Python 3.11 or newer. No installation beyond Python is needed.

```sh
python engine.py
python -m unittest -v
```

The reference engine uses the standard library. The engine writes deterministic synthetic inputs or scenario results into docs/sample.js. The demo loads this local file without network requests.
The browser controller in docs/app.js handles the experiment and docs/ui.js supplies the controls. Open docs/index.html or serve docs with python -m http.server 8000 -d docs.

5 Python tests passed locally. The regression checks cover compound losses, flat returns, clean replication, contaminated fills and cost stress. These checks cover defined scenarios only.


## Provenance

AI-assisted development. All simulations are hypothetical and use original synthetic fixtures. No investment advice. No external libraries, fonts, analytics or bundled third-party assets. Python is a separate runtime under the PSF License. No license is granted for original code.
