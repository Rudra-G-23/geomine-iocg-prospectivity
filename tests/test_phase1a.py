"""Phase 1A grid, eligibility and local-output checks."""

import json
import math
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import geopandas as gpd
import numpy as np
import polars as pl
import rasterio
from pyproj import Transformer
from rasterio.transform import from_origin
from shapely.geometry import box

from geomine_iocg_prospectivity import phase1a as p


class GridTests(unittest.TestCase):
    def test_boundary_and_signed_indices(self):
        self.assertEqual(p.grid_index(0, 0, 5000), (0, 0))
        self.assertEqual(p.grid_index(-0.01, -5000, 5000), (-1, -1))
        self.assertEqual(p.grid_index(5000, 9999, 5000), (1, 1))

    def test_cell_geometry_origin_and_repeatability(self):
        polygon = box(0, 0, 10000, 10000)
        a, transform, shape = p.make_grid(polygon, 5000)
        b, _, _ = p.make_grid(polygon, 5000)
        self.assertTrue(a.equals(b))
        self.assertEqual(shape, (2, 2))
        self.assertEqual(transform.c, 0)
        self.assertEqual(transform.f, 10000)
        self.assertEqual(set(a["cell_id"].to_list()), {"r0_c0", "r0_c1", "r1_c0", "r1_c1"})
        for row in a.iter_rows(named=True):
            self.assertEqual(
                p.grid_index(row["x_m"], row["y_m"], 5000), (row["grid_row"], row["grid_col"])
            )

    def test_coordinate_roundtrip(self):
        forward = Transformer.from_crs("EPSG:4283", p.GRID_CRS, always_xy=True)
        backward = Transformer.from_crs(p.GRID_CRS, "EPSG:4283", always_xy=True)
        x, y = forward.transform(136, -18)
        lon, lat = backward.transform(x, y)
        self.assertAlmostEqual(lon, 136, places=6)
        self.assertAlmostEqual(lat, -18, places=6)

    def test_allowlist_has_four_safe_named_inputs(self):
        features = p.load_features()
        config = json.loads(p.FEATURES.read_text())
        self.assertEqual(config["training_features"], [])
        self.assertEqual({f["component"] for f in features}, set("SDPT"))
        self.assertFalse(any("final" in f["source_layer"].lower() for f in features))
        self.assertFalse(any("deposit" in f["source_layer"].lower() for f in features))

    def test_raster_zero_is_data_and_nodata_is_missing(self):
        x, y = Transformer.from_crs("EPSG:4283", p.GRID_CRS, always_xy=True).transform(136, -18)
        west, south = math.floor(x / 5000) * 5000, math.floor(y / 5000) * 5000
        grid = pl.DataFrame(
            {
                "cell_id": ["zero", "missing"],
                "x_m": [west + 2500, west + 7500],
                "y_m": [south + 2500, south + 2500],
            }
        )
        transform = from_origin(west, south + 5000, 5000, 5000)
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "raster.tif"
            lon, lat = Transformer.from_crs(p.GRID_CRS, "EPSG:4283", always_xy=True).transform(
                west + 2500, south + 2500
            )
            with rasterio.open(
                path,
                "w",
                driver="GTiff",
                width=1,
                height=1,
                count=1,
                dtype="int32",
                crs="EPSG:4283",
                transform=from_origin(lon - 0.01, lat + 0.01, 0.02, 0.02),
                nodata=2147483647,
            ) as dst:
                dst.write(np.array([[0]], dtype=np.int32), 1)
            result = p.extract_feature(path, transform, (1, 2), grid, "test")
        self.assertTrue(result["coverage_test"][0])
        self.assertEqual(result["test"][0], 0)
        self.assertFalse(result["coverage_test"][1])
        self.assertIsNone(result["test"][1])

    def test_generated_table_schema_and_labels(self):
        path = p.ROOT / "data/processed/phase-1a/phase1a_cells.parquet"
        if not path.exists():
            self.skipTest("Run the local Phase 1A build first")
        table = pl.read_parquet(path)
        schema = json.loads((path.parent / "phase1a_schema.json").read_text())
        self.assertEqual(set(table.columns), set(schema))
        self.assertEqual(table["cell_id"].n_unique(), table.height)
        self.assertEqual(
            table.filter(pl.col("known_iocg"))["cell_id"].n_unique(), int(table["known_iocg"].sum())
        )
        self.assertEqual(set(table["label_status"].unique().to_list()), {"positive", "unlabelled"})
        self.assertFalse(
            any(
                schema[c]["role"] == "provisional_predictor"
                for c in ["cell_id", "longitude", "latitude", "known_iocg"]
            )
        )
        for feature in p.load_features():
            name = feature["column"]
            self.assertEqual(
                table.filter(~pl.col("coverage_" + name)).height, table[name].null_count()
            )
            self.assertEqual(
                table.filter(pl.col("coverage_" + name) == pl.col("missing_" + name)).height, 0
            )
        for row in table.select("x_m", "y_m", "grid_row", "grid_col").iter_rows(named=True):
            self.assertEqual(
                p.grid_index(row["x_m"], row["y_m"], 5000), (row["grid_row"], row["grid_col"])
            )

    def test_expert_baseline_isolation(self):
        output = p.ROOT / "data/processed/phase-1a"
        if not (output / "phase1a_cells.parquet").is_file():
            self.skipTest(
                "Optional historical Phase 1A: run pipeline --include-legacy to verify it"
            )
        comparison = pl.read_parquet(output / "phase1a_expert_comparison.parquet")
        cells = pl.read_parquet(output / "phase1a_cells.parquet")
        self.assertEqual(comparison["cell_id"].to_list(), cells["cell_id"].to_list())
        self.assertEqual(set(comparison.columns) & set(cells.columns), {"cell_id"})
        schema = json.loads((output / "phase1a_expert_schema.json").read_text())
        self.assertEqual(len(schema), 5)
        self.assertTrue(all(not value["training_allowed"] for value in schema.values()))
        manifest = json.loads((output / "phase1a_manifest.json").read_text())
        comparison_key = next(
            key for key in manifest["outputs"] if key.endswith("/phase1a_expert_comparison.parquet")
        )
        schema_key = next(
            key for key in manifest["outputs"] if key.endswith("/phase1a_expert_schema.json")
        )
        self.assertEqual(
            manifest["outputs"][comparison_key]["bytes"],
            (output / "phase1a_expert_comparison.parquet").stat().st_size,
        )
        self.assertEqual(
            manifest["outputs"][schema_key]["sha256"],
            p.sha256_file(output / "phase1a_expert_schema.json"),
        )

    def test_component_map_cannot_masquerade_as_input(self):
        features = p.load_features()
        features[0]["source_layer"] = "IOCG_C_S_norm_int"
        with tempfile.TemporaryDirectory() as temp:
            config = Path(temp) / "features.json"
            config.write_text(json.dumps({"features": features, "training_features": []}))
            with patch.object(p, "FEATURES", config), self.assertRaises(ValueError):
                p.load_features()

    def test_extraction_permission_does_not_grant_training(self):
        with tempfile.TemporaryDirectory() as temp:
            config = Path(temp) / "features.json"
            config.write_text(
                json.dumps({"features": p.load_features(), "training_features": ["source_s6"]})
            )
            with (
                patch.object(p, "FEATURES", config),
                self.assertRaisesRegex(ValueError, "Training features"),
            ):
                p.load_features()

    def test_local_label_deduplication(self):
        mask = p.RAW / "IOCG_Prospectivity/TISA_Investigation_Area/TISA_Investigation_Area.shp"
        polygon = gpd.read_file(mask).to_crs(p.GRID_CRS).geometry.iloc[0]
        positive, audit, counts = p.label_records(
            p.ROOT / "data/raw/149917_01_1.xlsx", polygon, 5000, "GDA94"
        )
        self.assertEqual(positive.height, positive["cell_id"].n_unique())
        self.assertEqual(counts["inside_footprint"], audit.filter(pl.col("in_footprint")).height)
        self.assertLessEqual(positive.height, counts["inside_footprint"])


if __name__ == "__main__":
    unittest.main()
