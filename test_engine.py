import unittest
import engine as e


class Validation(unittest.TestCase):
    def test_path(self):
        m = e.metrics([0.1, -0.2])
        self.assertAlmostEqual(m["total"], -12)
        self.assertAlmostEqual(m["draw"], -20)
        self.assertEqual(m["factor"], 0.5)
        self.assertIsNone(e.metrics([0, 0])["sharpe"])

    def test_audit(self):
        a = e.report(e.sample(), False, 5)
        b = e.report(e.sample(), True, 5)
        self.assertEqual(a["claimed"], b["audit"])
        self.assertFalse(any(t["issues"] for t in a["trades"]))
        self.assertEqual(max(len(t["issues"]) for t in b["trades"]), 4)
        self.assertLess(
            e.report(e.sample(), False, 30)["audit"]["total"], a["audit"]["total"]
        )

    def test_fixed_trades(self):
        r = e.report(e.sample(), False, 5)
        self.assertAlmostEqual(r["fixed"][1][1], r["claimed"]["total"])
        self.assertTrue(all(a[1] > b[1] for a, b in zip(r["fixed"], r["fixed"][1:])))

    def test_future_prices_do_not_change_earlier_decisions(self):
        market = e.sample()
        a = e.report(market, False, 5)
        for bar in market[120:]:
            bar["close"] *= 0.95
        b = e.report(market, False, 5)
        self.assertEqual(a["folds"][:2], b["folds"][:2])
        self.assertEqual(a["folds"][2][1], b["folds"][2][1])
        self.assertEqual(a["audit"]["curve"][:41], b["audit"]["curve"][:41])

    def test_extension(self):
        a = e.replication(5, 0, 10)
        self.assertEqual(a, e.replication(5, 0, 10))
        self.assertEqual(len(a["runs"]), 10)
        self.assertEqual(
            a["runs"][0][1], e.report(e.sample(1000, 0), False, 5)["audit"]["total"]
        )
