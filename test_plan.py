import argparse
import unittest
from decimal import Decimal

from plan import device, estimate, positive
from worker import MODELS


class BudgetTests(unittest.TestCase):
    def test_full_plan(self):
        gpus = [device(x) for x in ["RTX4090=0.57", "RTX5090=0.74", "H100=2.47"]]
        lines = list(estimate(gpus, Decimal(30), MODELS))
        self.assertEqual(len(lines), 18)
        self.assertEqual(sum(r["planned_output_tokens"] for r in lines), 299520)
        self.assertEqual(sum(r["estimated_gpu_usd"] for r in lines), Decimal("11.34"))
        self.assertEqual([r["device"] for r in lines[::6]], ["RTX4090", "RTX5090", "H100"])

    def test_invalid_rates(self):
        for value in ("NaN", "-2", "0", "Inf", "", "USD"):
            with self.assertRaises(argparse.ArgumentTypeError):
                positive(value)

    def test_single_model(self):
        lines = list(estimate([device("A100=2")], Decimal(10), ["qwen"]))
        self.assertEqual([r["session"] for r in lines], [1, 2, 3])
