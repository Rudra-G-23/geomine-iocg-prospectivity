import unittest

import numpy as np

from geomine_iocg_prospectivity.phase_b3 import (
    component_scores,
    ensemble_explanation,
    fit_bags,
    geometric_score,
    load_config,
)


class PhaseB3Tests(unittest.TestCase):
    def test_eligibility(self):
        config = load_config()
        self.assertEqual(len(config["features"]), 8)
        self.assertEqual(len(config["components"]), 4)

    def test_zero_and_missing(self):
        values = [[0, 500, 0, 0], [np.nan, 0, 1000, 0], [np.nan, np.nan, 500, 0]]
        scores, covered = component_scores(values, [[0, 1], [2, 3], [0, 2], [1, 3]])
        self.assertEqual(scores[0, 0], 0.5)
        self.assertEqual(scores[0, 1], 0)
        self.assertFalse(covered[1, 0])
        self.assertTrue(np.isnan(scores[2, 0]))
        self.assertEqual(geometric_score([[1, 1, 1, 0]])[0], 0)
        self.assertTrue(np.isnan(geometric_score([[1, 1, 1, np.nan]])[0]))

    def test_ensemble_reconstruction_and_reproducibility(self):
        x = np.array([[0, 1], [1, 0], [2, 1], [3, 3], [4, 2], [5, 4]], dtype=float)
        y = np.array([0, 0, 0, 1, 0, 1])
        first = fit_bags(x, y, count=2)
        second = fit_bags(x, y, count=2)
        score, intercept, terms = ensemble_explanation(first, x)
        np.testing.assert_allclose(score, intercept + terms.sum(axis=1), atol=1e-10)
        np.testing.assert_allclose(score, ensemble_explanation(second, x)[0])


if __name__ == "__main__":
    unittest.main()
