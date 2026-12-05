"""Frozen artifact and post-score distance contract checks."""

import unittest

import numpy as np
import polars as pl

from geomine_iocg_prospectivity.serving_contract import (
    load_deposit_distances,
    load_serving_cells,
    validate_serving_cells,
)


class ServingContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cells = load_serving_cells()

    def test_actual_artifact_and_distances_align(self):
        distances = load_deposit_distances(cells=self.cells)
        self.assertEqual(distances.height, self.cells.height)
        self.assertGreaterEqual(distances["nearest_coordinate_valid_workbook_deposit_m"].min(), 0)

    def test_zero_criterion_is_observed(self):
        row = self.cells.filter(pl.col("source_s2") == 0).row(0, named=True)
        self.assertTrue(row["coverage_source_s2"])
        self.assertFalse(row["missing_source_s2"])

    def test_tampered_component_rejected(self):
        altered = self.cells.with_columns(
            pl.when(pl.col("cell_id") == self.cells["cell_id"][0])
            .then(pl.col("component_source") + 0.01)
            .otherwise(pl.col("component_source"))
            .alias("component_source")
        )
        with self.assertRaisesRegex(ValueError, "Component disagrees"):
            validate_serving_cells(altered)

    def test_tied_zero_percentile_is_average_rank(self):
        zeros = self.cells.filter(pl.col("improved_baseline_score") == 0)
        self.assertEqual(zeros.height, 28040)
        expected = ((zeros.height + 1) / 2) / self.cells.height * 100
        self.assertTrue(np.allclose(zeros["selected_percentile"].to_numpy(), expected))


if __name__ == "__main__":
    unittest.main()
