# GeoMine map and Analyst

React + TypeScript + OpenLayers. `src/` is the only editable application source.
The normal product uses the canonical API; Docker builds the interface in API mode and
serves it with the API from one origin. See [deployment](../deploy/README.md).

| Path | Role |
|---|---|
| `src/data/` | Typed API and optional snapshot adapters, projection and transport checks. |
| `src/map/` | OpenLayers rendering, camera behavior and quantitative scales. |
| `src/components/` | Inspect, targets, Analyst, help and evidence views. |
| `src/analyst/` | Live API client and explicitly separate snapshot answers. |
| `src/interactions/`, `src/search/` | Context identity, map tour and location/cell search. |
| `src/styles/` | Application styles. |
| `public/basemap/` | Small local geographical context and its attribution. |
| `public/snapshot/` | Generated optional offline scientific export, absent on a clean clone. |
| `e2e/` | Historical browser harness and manual checks. |
| `scripts/` | Frontend development/test entry helpers. |
| `dist/` | Generated production build, never hand-edit. |

## Developer workflow

Use Node 24.x (`.nvmrc`) and locked dependencies. From this directory:

```bash
npm ci
npm run typecheck
npm test
npm run build
```

`npm test` runs all suites when the generated snapshot directory exists. Before the pipeline
has exported it, eight real-data suites are explicitly excluded and one grid-palette test
is skipped. Independent HTTP/API, release identity, display preference and map scale tests
still run. A present but incomplete snapshot fails the real-data tests. For an explicit
release verification that refuses a missing snapshot, run `npm run test:integration`.
These are scientific parity checks, so do not replace their expected data with mock results.

For live editing, start the canonical Analyst API on port 8000 from the repository root:

```bash
uv run uvicorn geomine_iocg_prospectivity.analyst_app:app --host 127.0.0.1 --port 8000
```

Then run `npm run dev` in this folder. Vite forwards `/api/*` to the canonical API and removes
the prefix. `GEOMINE_DEV_API_URL` can change that backend address. This proxy is for the
unprefixed `analyst_app`; the combined Docker `web_app` already mounts the API at `/api`.
Use the normal Docker command for the combined application.

API mode is the default. To create a deliberately static archive after a completed export,
set `VITE_DATA_MODE=snapshot` before `npm run build`. It displays stored scientific data and
prepared Analyst scenarios; a static host cannot run the live Analyst or dynamic targets.
The app never substitutes snapshot data when an API request fails.

Never put provider keys in this directory or any `VITE_` variable. Vite settings are public
build-time values. The API holds provider credentials and validates every returned number.
Contains data from Geoscience Australia, licensed under CC BY 4.0.
