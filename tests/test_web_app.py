"""The one-origin web server must start the mounted API lifespan exactly once."""

from contextlib import asynccontextmanager

import pytest
from fastapi import FastAPI, Request
from fastapi.testclient import TestClient

from geomine_iocg_prospectivity.web_app import create_app


def test_api_lifespan_static_ui_and_unknown_routes(tmp_path):
    (tmp_path / "index.html").write_text("<h1>GeoMine</h1>")
    events = []

    @asynccontextmanager
    async def lifecycle(app):
        events.append("start")
        app.state.ready = True
        yield
        events.append("stop")

    backend = FastAPI(lifespan=lifecycle)

    @backend.get("/health")
    def health(request: Request):
        return {"ready": request.app.state.ready}

    with TestClient(create_app(tmp_path, backend)) as client:
        assert events == ["start"]
        assert client.get("/api/health").json() == {"ready": True}
        assert client.get("/").text == "<h1>GeoMine</h1>"
        assert client.get("/api/docs").status_code == 200
        assert client.get("/api/missing").status_code == 404
        assert client.get("/.env").status_code == 404
    assert events == ["start", "stop"]


def test_missing_ui_fails_before_readiness(tmp_path):
    with pytest.raises(RuntimeError, match="Frontend build is missing"):
        with TestClient(create_app(tmp_path, FastAPI())):
            pass
