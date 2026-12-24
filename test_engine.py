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
