import unittest

import numpy as np

from geomine_iocg_prospectivity.baseline import geometric_score


class BaselineTests(unittest.TestCase):
    def test_scores(self):
        np.testing.assert_allclose(
            geometric_score([[1, 1, 1, 1], [0, 1, 1, 1], [0.5, 0.5, 0.5, 0.5]]), [100, 0, 50]
        )

    def test_missing(self):
        self.assertTrue(np.isnan(geometric_score([[np.nan, 1, 1, 1]])[0]))

    def test_invalid(self):
        with self.assertRaises(ValueError):
            geometric_score([[2, 1, 1, 1]])

    def test_infinity(self):
        for value in [np.inf, -np.inf]:
            with self.assertRaises(ValueError):
                geometric_score([[value, 1, 1, 1]])
