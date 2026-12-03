"""Training allowlist and deterministic dataset invariants."""

import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from geomine_iocg_prospectivity import phase1b_dataset as dataset


class DatasetTests(unittest.TestCase):
    def test_deposit_informed_criteria_rejected(self):
        config = json.loads(dataset.FEATURES.read_text())
        for name in ("P2a_norm_int", "P2b_norm_int", "IOCG_Final"):
            altered = json.loads(json.dumps(config))
            altered["features"][2]["source_layer"] = name
            with tempfile.TemporaryDirectory() as directory:
                path = Path(directory) / "features.json"
                path.write_text(json.dumps(altered))
                with patch.object(dataset, "FEATURES", path):
                    with self.assertRaises(ValueError):
                        dataset.load_features()

    def test_core_components_and_review_complete(self):
        features = dataset.load_features()
        self.assertEqual({f["component"] for f in features}, set("SDPT"))
        config = json.loads(dataset.FEATURES.read_text())
        self.assertEqual(len(config["criterion_review"]), 31)
        self.assertEqual(config["training_features"], [f["column"] for f in features])
