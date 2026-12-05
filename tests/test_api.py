"""End-to-end API checks against the frozen local artifacts."""

import math
import unittest

from fastapi.testclient import TestClient

from geomine_iocg_prospectivity.api import app


class ApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.client.__enter__()

    @classmethod
    def tearDownClass(cls):
        cls.client.__exit__(None, None, None)

    def test_health_meta_and_openapi(self):
        self.assertEqual(self.client.get("/health").json()["cells"], 30380)
        meta = self.client.get("/meta").json()
        self.assertEqual(meta["selected_model"]["name"], "E2 expanded geological baseline")
        self.assertNotIn("bagged_logit", meta["selected_model"])
        self.assertIn("/targets", self.client.get("/openapi.json").json()["paths"])

    def test_cell_and_explanation(self):
        row = app.state.rows[0]
        query = {"lat": row["latitude"], "lon": row["longitude"]}
        response = self.client.get("/cell", params=query)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["cell_id"], row["cell_id"])
        explanation = self.client.get("/explain", params=query).json()
        self.assertEqual(explanation["cell_id"], row["cell_id"])
        self.assertEqual(len(explanation["criteria"]), 8)
        self.assertEqual(len(explanation["drivers"]), 3)
        if row["improved_baseline_score"] == 0:
            self.assertFalse(explanation["percentile_is_informative"])

    def test_outside_and_invalid(self):
        self.assertEqual(self.client.get("/cell", params={"lat": 0, "lon": 0}).status_code, 404)
        self.assertEqual(self.client.get("/cell", params={"lat": 91, "lon": 140}).status_code, 422)
        self.assertEqual(self.client.get("/targets", params={"n": 0}).status_code, 422)
        self.assertEqual(self.client.get("/targets", params={"bbox": "bad"}).status_code, 422)

    def test_dynamic_targets_and_layers(self):
        targets = self.client.get("/targets", params={"n": 5, "min_km_from_known": 10}).json()
        self.assertEqual(len(targets), 5)
        for target in targets:
            self.assertGreaterEqual(target["nearest_known_deposit_km"], 10)
            self.assertGreater(target["score"], 0)
            self.assertIn(" is ", target["geological_reason"])
        for index, left in enumerate(targets):
            lrow = app.state.by_id[left["cell_id"]]
            for right in targets[index + 1 :]:
                rrow = app.state.by_id[right["cell_id"]]
                self.assertGreaterEqual(
                    math.dist((lrow["x_m"], lrow["y_m"]), (rrow["x_m"], rrow["y_m"])), 20000
                )
        deposits = self.client.get("/layers/known-deposits").json()
        self.assertEqual(deposits["count"], 28)
        self.assertEqual(deposits["features"][0]["properties"]["record_type"], "known_iocg_deposit")
        self.assertEqual(self.client.get("/layers/known-positive-cells").json()["count"], 25)
        self.assertEqual(self.client.get("/layers/score", params={"limit": 1}).status_code, 422)

    def test_full_grid_and_bounded_layers(self):
        grid = self.client.get("/layers/score/grid")
        self.assertEqual(grid.status_code, 200)
        body = grid.json()
        self.assertEqual(body["count"], 30380)
        self.assertEqual(len(body["cells"]), 30380)
        self.assertEqual(body["crs"], "EPSG:3577")
        subset = self.client.get("/layers/score/grid", params={"bbox": "140,-21,141,-20"}).json()
        self.assertLess(subset["count"], body["count"])
        self.assertEqual(subset["count"], len(subset["cells"]))
        self.assertEqual(self.client.get("/layers/unknown/grid").status_code, 404)

    def test_acceptance_coordinates_and_zero_explanation(self):
        for latitude, longitude, expected in [
            (-20.70, 140.50, "r-451_c175"),
            (-19.65, 134.19, "r-422_c45"),
        ]:
            with self.subTest(latitude=latitude, longitude=longitude):
                response = self.client.get("/explain", params={"lat": latitude, "lon": longitude})
                self.assertEqual(response.status_code, 200)
                body = response.json()
                self.assertEqual(body["cell_id"], expected)
                self.assertEqual(body["score"], 0)
                self.assertIn("geometric mean zero", body["zero_score_explanation"])
                self.assertTrue(body["favorable_evidence"])
                self.assertTrue(body["limiting_evidence"])
                measured = body["measured_coverage"]
                self.assertEqual(body["thin_coverage"], measured["thin_coverage"])
                if app.state.phase4_coverage is not None:
                    self.assertEqual(measured["status"], "measured")
                    self.assertEqual(len(measured["fractions"]), 8)
                else:
                    self.assertIsNone(body["thin_coverage"])

    def test_typed_openapi_responses(self):
        paths = self.client.get("/openapi.json").json()["paths"]
        for path in ("/health", "/meta", "/explain", "/layers/{layer}", "/layers/{layer}/grid"):
            with self.subTest(path=path):
                self.assertIn(
                    "$ref",
                    paths[path]["get"]["responses"]["200"]["content"]["application/json"]["schema"],
                )
