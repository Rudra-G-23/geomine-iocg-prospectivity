"""Validate the actual IOCG deposit overlay source."""

import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from geomine_iocg_prospectivity.serving_contract import load_known_deposits


class KnownDepositsTests(unittest.TestCase):
    def test_in_footprint_records_are_actual_coordinates(self):
        deposits = load_known_deposits()
        self.assertEqual(deposits.height, 28)
        self.assertEqual(deposits["cell_id"].n_unique(), 26)
        self.assertEqual(
            set(deposits.columns),
            {"deposit_name", "deposit_type", "longitude", "latitude", "cell_id"},
        )
        self.assertTrue((deposits["longitude"] > 130).all())
        self.assertTrue((deposits["latitude"] < -13).all())

    def test_missing_artifact_is_reported(self):
        with TemporaryDirectory() as directory:
            with self.assertRaisesRegex(FileNotFoundError, "Known-deposit audit missing"):
                load_known_deposits(Path(directory) / "missing.parquet")
