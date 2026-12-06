"""Serve the production frontend and the canonical analyst API at one origin."""

from __future__ import annotations

import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from .analyst_app import app as api_app
from .paths import ROOT


def create_app(frontend_dir: Path | None = None, api: FastAPI | None = None) -> FastAPI:
    frontend = frontend_dir or Path(os.environ.get("GEOMINE_FRONTEND_DIST", ROOT / "frontend/dist"))
    backend = api if api is not None else api_app

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        # ASGI subapplication lifespan events are not automatically run by Mount.
        # Readiness requires both verified serving artifacts and a real UI build.
        if not (frontend / "index.html").is_file():
            raise RuntimeError(
                "Frontend build is missing. Run npm ci and npm run build in frontend/, "
                "or start with docker compose up --build -d."
            )
        async with backend.router.lifespan_context(backend):
            yield

    site = FastAPI(
        title="GeoMine",
        version="0.2.0",
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
        lifespan=lifespan,
    )
    site.mount("/api", backend)

    @site.get("/healthz", include_in_schema=False)
    def healthz():
        return JSONResponse({"status": "ok", "api": "/api/health", "docs": "/api/docs"})

    site.mount("/", StaticFiles(directory=frontend, html=True, check_dir=False), name="frontend")
    return site


app = create_app()
