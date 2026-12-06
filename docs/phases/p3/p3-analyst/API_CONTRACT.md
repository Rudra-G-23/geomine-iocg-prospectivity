# Analyst API contract

## Request

```json
{
  "question": "What is the IOCG score near Cloncurry (-20.70, 140.50), and why?",
  "scenario": "explain",
  "provider": "auto",
  "request_id": "ui-generated-unique-id",
  "context": {"lat": -20.70, "lon": 140.50, "model_version": "phase-b3-v1"}
}
```

Scenario is optional and is a stable intent enum, not the existing frontend's potentially different example IDs. Map the actual existing scenario IDs locally; never change labels or question text. Context is optional except for cell-relative questions without explicit coordinates or a known acceptance bookmark. A frozen `cell_id` and model version guard selected-cell actions. Explicit coordinates/bookmarks override selection for location, but retain model version. Target inputs `n` (1–20), `min_km_from_known`, `spacing_km`, and `bbox` are optional. Inputs outside validated bounds fail; target limit 20 bounds model context and response size. For custom follow-ups use the prior frozen cell context explicitly; no server-side arbitrary chat history is kept in this version.

## Response structure (shape only; no sample scientific numbers)

`status`: ok / unsupported / needs_context / unavailable. `answer`: verified plain text. `provider`: actual groq / ollama / deterministic. `model`: actual model name or null. `attempts`: provider stage/status. `tool_calls`: identifier, tool name, validated arguments and compact result; `facts`: evidence-bound text, tool ID, field paths and required marker; `selected_fact_ids`: accepted IDs; `grounding`: passed, numbers_checked, unsupported, method. `focus_cells`: immutable validated cell coordinates/ID/version. `limitation`: setup hint or other limitation, optional. `request_id`: echoed client request ID. Numeric check success for an honest refusal does not imply the requested dataset exists.

`GET /analyst/status` distinguishes a configured key from reachable local service/model. It never tests paid billing or returns the key. Tool errors never expose raw provider responses. Project startup still fails on missing or invalid canonical serving artifacts. `POST /ask` has a bounded concurrent-inference limit; HTTP 429 leaves map endpoints available.

## Tool mapping for existing prepared examples

| # | Scenario enum | Actual API evidence | Answer behavior |
|---:|---|---|---|
| 1 | explain | `/explain` Cloncurry | Score, percentile (zero tie caveat), actual drivers, limiting components |
| 2 | targets | `/targets?n=5&min_km_from_known=10&spacing_km=20` | Dynamic results with coords, score, reason, distance and frozen focus cells |
| 3 | validation | `/meta` | Selected E2 east/west AUC and capture at 10% of area, positive cell counts; development caveat |
| 4 | regions | `/analyst/regions` | Two actual aggregates and explicit comparison bounds, not point substitution |
| 5 | contributor | `/explain` Tennant Creek | Strongest responding components and all tied winning criteria; not additive attribution |
| 6 | drilling | `/analyst/capabilities` | No drilling/assay/tenure data, not zero holes |
| 7 | price | `/analyst/capabilities` | No market price data, no guess |
| 8 | coverage | `/explain` + `/analyst/coverage` | Actual missing criteria and sampled thin flags if measured, unknown otherwise |
| 9 | ga | `/explain` + `/analyst/capabilities` | E2 vs GA native values, own limiting evidence, no unsupported causal GA attribution |
| 10 | probability | `/analyst/capabilities` | Refuse invented calibrated probability or tonnage |

Use existing React visualizations from verified `tool_calls` data, not by parsing generated answer prose. Existing snapshot-mode prepared answers are a separate capability and should retain their labelled status. The new live API is authoritative in API mode. If the provider fails but the API works, the response has `provider=deterministic`, not a simulated model response. If backend is unreachable, display setup instructions and retain existing prepared UI only under its explicit offline identity. No API key belongs in browser code.
