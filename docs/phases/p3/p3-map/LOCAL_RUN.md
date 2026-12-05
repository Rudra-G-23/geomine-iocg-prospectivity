# Local run

## Fastest preview

1. Extract the ZIP.
2. Open a terminal in `geomine-phase3-map`.
3. Run `python3 -m http.server 5173 --bind 127.0.0.1 --directory frontend/dist`.
4. Open `http://127.0.0.1:5173`.

The final snapshot build contains its data and basemap locally. It does not make required external network requests. Do not double-click HTML: browser modules and fetch requests need an HTTP origin. Stop the server with Ctrl+C.

Python is used only as a static file server here. The application does not start a model, read rasters or require exporter dependencies while viewing. Bind to loopback (`127.0.0.1`) as shown. Access from another device would require deliberately configuring a LAN binding and firewall; it is not enabled by default.

## Edit and rebuild

Install Node 24.x (verified 24.22.3) once. Inside `frontend`:

```bash
npm ci
npm run dev -- --host 127.0.0.1
```

Open Vite’s printed Local URL. When finished editing:

```bash
npm run typecheck
npm test
npm run build
```

The build’s paths are relative and navigation uses in-page state/hash URLs. A static Python server needs no route-rewrite configuration. `npm run preview` serves the snapshot build; it is not the documented API proxy mode.

## Existing local API

Use the matching original GeoMine repository. This package is a frontend/export integration package, not a replacement for the full Phase 2 service.

Required: matching B3 cells; Phase 1B deposit audit and its manifest; B3 feature configuration, manifest and metrics; the full Phase 2 deposit-distance Parquet and its manifest. Preserve the service’s startup validators.

In a terminal at the original repository root:

```bash
uv run uvicorn geomine_iocg_prospectivity.analyst_app:app --host 127.0.0.1 --port 8000
```

In a second terminal:

```bash
cd frontend
npm ci
VITE_DATA_MODE=api VITE_API_BASE=/api npm run dev -- --host 127.0.0.1
```

The Phase 4 entrypoint preserves the Phase 2 routes and mounts the grounded Analyst routes
once. In API mode, all ten existing examples and free text use `/api/ask`. The Analyst panel
offers Automatic, Groq, Local Ollama and Verified API providers. For local inference, run
`ollama serve` and install `qwen3:1.7b` only if `ollama list` does not already show it. Provider
keys remain server-side. Snapshot mode remains explicitly prepared-answer only.

The `/api` prefix is proxied by Vite to `http://127.0.0.1:8000`, with the prefix removed. No wildcard CORS change is required. The app displays **Local API**. If the service fails it displays an error and stays in API mode. It never silently falls back to a snapshot.

This session could not verify a live service because `data/processed/phase-b3/phase_b3_deposit_distances.parquet` was absent. Adapter tests use mocked HTTP transport and are explicitly not an end-to-end service test.

Snapshot mode always uses the verified saved targets. API mode can request dynamic targets only after the full existing service validates and starts. Default API filtering uses 20 requested targets, 10 km exclusion and 20 km spacing; short or empty responses are valid.

## Troubleshooting

- **Snapshot not found:** check that the server’s directory is `frontend/dist` and that `snapshot` and `basemap` are still alongside `index.html`.
- **Local API unavailable:** check `/health`, the server terminal and the exact missing data path. Do not remove validation to make it start.
- **Outside modelled support:** use a bookmark or saved target. A geographic bounding box is not a guarantee that every cell inside is modelled.
- **Map cannot render:** coordinate search and target evidence remain usable. The delivered map uses Canvas and does not require WebGL2.
- **Zero score:** inspect the four component bars. A zero component makes the geometric mean zero. This is a valid result.
- **Different scores after replacement:** regenerate the whole snapshot from a single validated artifact version; do not mix old chunks and new grid files.
