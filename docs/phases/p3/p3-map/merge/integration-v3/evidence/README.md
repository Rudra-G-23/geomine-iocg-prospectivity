# Integration evidence

These screenshots were captured on 2026-12-05 (UTC) from Chromium via an ad hoc Playwright
1.65.2 harness at 1440×900. They are evidence of the local integration, not a permanent
cross-browser or accessibility test suite.

| File | Mode | Cell | What it shows |
|---|---|---|---|
| `api-mode-r-451_c175.png` | Local API through Vite `/api` proxy | `r-451_c175` (Cloncurry review point) | Data source dialog reports `Local API`, 30,380 cells, model `phase-b3-v1`; Inspect shows score 0 with deposition 0. |
| `snapshot-mode-r-422_c45.png` | Offline snapshot from `frontend/dist` | `r-422_c45` (Tennant Creek review point) | Data source dialog reports `Data snapshot`, 30,380 cells, model `phase-b3-v1`; Inspect shows score 0 with deposition 0. |

The browser checks also asserted that API mode requested `/api/health`, `/api/meta`,
`/api/layers/score/grid`, `/api/layers/known-deposits`, `/api/layers/known-positive-cells`,
`/api/targets`, `/api/cell` and `/api/explain`, and that snapshot mode made no `/api/` or
non-local request and loaded one local explanation chunk. Both runs reported no page or
console errors. Exact commands and timings are in `../INTEGRATION_REPORT.md`.
