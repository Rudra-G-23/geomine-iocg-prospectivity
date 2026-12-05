"""Selected E2 explanation checks against the actual serving artifact."""

import unittest
from pathlib import Path

import polars as pl

from geomine_iocg_prospectivity.explanation import (
    COMPONENTS,
    explain_cell,
    reconstruct_score,
    validate_serving_scores,
)

DATA = Path(__file__).resolve().parents[1] / "data/processed/phase-b3/phase_b3_cells.parquet"


class ExplanationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cells = pl.read_parquet(DATA)

    def test_every_serving_cell_reconstructs(self):
        validate_serving_scores(self.cells)

    def test_zero_is_covered_nonresponse(self):
        row = self.cells.filter(pl.col("improved_baseline_score") == 0).row(0, named=True)
        result = explain_cell(row)
        self.assertEqual(result["score"], reconstruct_score(row))
        self.assertEqual(result["score"], 0)
        self.assertTrue(result["complete_coverage"])
        self.assertEqual(result["missing_criteria"], [])
        self.assertFalse(result["percentile_is_informative"])
        self.assertIsNone(result["thin_coverage"])
        self.assertTrue(result["favorable_evidence"])
        self.assertTrue(result["limiting_evidence"])
        self.assertIn("geometric mean zero", result["zero_score_explanation"])
        self.assertIn("Deposition is zero", result["drivers"][-1])
        self.assertIn("not evidence of moderate prospectivity", result["limitations"])
        self.assertNotIn("bagged", str(result))

    def test_positive_cell_explains_weakest_component(self):
        row = self.cells.filter(pl.col("improved_baseline_score") > 0).row(0, named=True)
        result = explain_cell(row)
        weakest = min(result["components"], key=result["components"].get)
        self.assertIsNone(result["zero_score_explanation"])
        self.assertEqual(len(result["drivers"]), 3)
        self.assertIn(weakest.capitalize(), result["limiting_evidence"][0])
        self.assertEqual(result["drivers"][-1], result["limiting_evidence"][0])

    def test_zero_with_missing_criterion_does_not_claim_both_covered(self):
        row = dict(self.cells.row(0, named=True))
        row["trap_t1b1"] = None
        row["coverage_trap_t1b1"] = False
        row["missing_trap_t1b1"] = True
        result = explain_cell(row)
        self.assertIn("trap_t1b1 is missing", result["limiting_evidence"][0])
        self.assertNotIn("both covered", result["limiting_evidence"][0])
        self.assertFalse(result["complete_coverage"])

    def test_winners_include_ties_and_missing_is_distinct(self):
        row = dict(self.cells.row(0, named=True))
        row["source_s6"] = row["source_s2"] = 500.0
        row["component_source"] = 0.5
        row["improved_baseline_score"] = reconstruct_score(row)
        result = explain_cell(row)
        self.assertEqual(result["winning_criteria"]["source"], list(COMPONENTS["source"]))
        row["source_s6"] = None
        row["coverage_source_s6"] = False
        row["missing_source_s6"] = True
        row["improved_baseline_score"] = reconstruct_score(row)
        result = explain_cell(row)
        self.assertIn("source_s6", result["missing_criteria"])
        self.assertFalse(result["complete_coverage"])

    def test_selected_score_and_version_are_checked(self):
        row = dict(self.cells.row(0, named=True))
        row["improved_baseline_score"] = 50.0
        with self.assertRaisesRegex(ValueError, "Selected score"):
            explain_cell(row)
        row["model_version"] = "other"
        with self.assertRaisesRegex(ValueError, "version"):
            explain_cell(row)
