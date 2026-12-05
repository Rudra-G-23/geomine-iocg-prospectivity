import unittest

import numpy as np
import polars as pl

from geomine_iocg_prospectivity.spatial_ml import (
    capture,
    fit_reference,
    predictor_matrix,
    spatial_splits,
)


class SpatialMLTests(unittest.TestCase):
    def test_ties_are_fractional_and_order_independent(self):
        self.assertAlmostEqual(capture([1, 0, 0, 1], [1, 1, 1, 1], 0.1), 0.1)
        self.assertAlmostEqual(capture([1, 0, 1, 0], [3, 2, 2, 1], 0.5), 0.75)
        self.assertEqual(capture([1, 0], [2, 1], 0), 0)
        self.assertIsNone(capture([0, 0], [2, 1], 0.5))

    def test_leakage_rejected(self):
        with self.assertRaises(ValueError):
            predictor_matrix(pl.DataFrame({"known_iocg": [True]}), ["known_iocg"])

    def test_spatial_buffer(self):
        frame = pl.DataFrame(
            {"x_m": [500000, 575000, 625000, 675000], "spatial_block_id": ["a", "b", "c", "d"]}
        )
        for _, train, test in spatial_splits(frame):
            self.assertFalse(np.any(train & test))
            self.assertGreaterEqual(
                np.min(
                    np.abs(frame["x_m"].to_numpy()[train, None] - frame["x_m"].to_numpy()[test])
                ),
                50000,
            )

    def test_reproducible_fit(self):
        x = np.random.default_rng(4).normal(size=(40, 4))
        y = np.array([1] * 5 + [0] * 35)
        a = fit_reference(x, y)
        b = fit_reference(x, y)
        np.testing.assert_array_equal(a.decision_function(x), b.decision_function(x))
        np.testing.assert_allclose(a[0].mean_, x.mean(axis=0))

    def test_logit_contributions_reconstruct_prediction(self):
        x = np.random.default_rng(9).normal(size=(40, 4))
        y = np.array([1] * 5 + [0] * 35)
        model = fit_reference(x, y)
        contributions = model[0].transform(x) * model[-1].coef_[0]
        np.testing.assert_allclose(
            contributions.sum(axis=1) + model[-1].intercept_[0], model.decision_function(x)
        )
