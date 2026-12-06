"""Add the Phase 4 routes without replacing the canonical API or lifespan.

Run: uv run uvicorn geomine_iocg_prospectivity.analyst_app:app --host 127.0.0.1 --port 8000
"""

from fastapi import HTTPException
from fastapi.responses import FileResponse

from geomine_iocg_prospectivity.analyst.routes import router
from geomine_iocg_prospectivity.api import app
from geomine_iocg_prospectivity.paths import ROOT

if any(getattr(route, "path", None) == "/ask" for route in app.routes):
    raise RuntimeError(
        "Existing /ask route detected; integrate the analyst router explicitly rather than duplicating it."
    )
app.include_router(router)


@app.get("/analyst/preview", include_in_schema=False)
def analyst_preview():
    path = ROOT / "preview/analyst.html"
    if not path.is_file():
        raise HTTPException(404, "Optional preview HTML is not installed")
    return FileResponse(path, media_type="text/html")
