# Phase 4 implementation — additive integration package

## Source review and boundaries

Source: uploaded `geomine-pharse3-map.zip`. The container had no central directory; it ended exactly after the 321st intact local ZIP entry. All recovered entries passed their uncompressed length and CRC32 checks. Recovered: `docs/phases/p3/merge/integration-v3/INTEGRATION_REPORT.md`, `DATA_LINKAGE.md`, original Phase 3/V3 briefs, integration/source delivery manifest, project context, and Phase 2 API documentation. The integration report describes branch `feat/phase-3-map-and-ai-analyst` at `d5f67c6`; that is reported provenance, not a verified live Git head. The manifest lists `frontend/src/analyst/scenarios.ts`, `resolve.ts`, `types.ts`, `selectedCell.ts`, `presentation.ts`, `frontend/src/components/AnalystPanel.tsx`, `frontend/src/App.tsx` and `frontend/src/data/api.ts`, but those bytes are absent in the truncated upload. Prior complete archive `geomine-pharse2-fix-review.zip` at `ebf2b1b` was used to inspect actual `api.py`, the B3 feature configuration and serving-contract implementation. The exact ten question texts and expected visual behaviour were recovered from `.agents/prompts/p3/02-prompt-phase-3-ui-ux.md`, section 10. No reconstructed or guessed replacement React source has been supplied.

The original brief requires one API, tool-calling analyst, number verification with rounding, graceful failures, and a ten-question eval. It permits free API tiers or local models. We keep the selected E2 geological model and all serving artifacts unchanged.

## Architecture

```mermaid
flowchart TD
    UI[Existing map and Analyst examples] --> ASK[POST /ask]
    ASK --> ROUTE[Prepared intent or native tool selection]
    ROUTE --> API[Internal HTTP call to same canonical API]
    API --> EVIDENCE[Relevant evidence projection]
    EVIDENCE --> FACTS[Evidence-bound answer facts]
    FACTS --> MODEL[Groq or Ollama fact selection]
    MODEL --> VERIFY[Required fact IDs and numerical verification]
    VERIFY --> ANSWER[Verified answer and tool evidence]
    FACTS --> FALLBACK[Deterministic answer on model failure]
    FALLBACK --> VERIFY
```

Provider selection: `auto` uses configured Groq, then local Ollama if the provider fails, then deterministic. No key means Groq is never contacted. Explicit `groq` or `ollama` tests that provider only. A single inference lock protects the 8 GB laptop. API requests use a fixed allowlist and ASGI HTTP transport; all numerical/geological information is acquired from canonical endpoints. Region aggregates and optional coverage artifact access occur **inside** API endpoints only. Model calls contain compact facts and/or a short question with frozen map context, never the full grid or raw data. The model cannot execute arbitrary code or query arbitrary URLs. Prompt injection cannot change tool permissions.

Design trade-off: prepared actions intentionally bypass probabilistic routing, then call the model for selecting/ordering verified answer facts. Free questions outside the deterministic vocabulary may use the provider's native function call to choose an evidence tool. The model's output contract is IDs, not free-form generated geology. This sacrifices expressive prose for factual safety and small local-model viability. We do not claim a fully unconstrained conversational agent. Explicit selected context is revalidated against returned cell/model identity; the frontend must freeze that context and use the returned focus cells for map actions. Provider-neutral refusal and no-provider paths are legitimate product behavior, not LLM benchmark successes.

## Endpoints added

| Endpoint | Purpose |
|---|---|
| `POST /ask` | Typed request, actual tool calls, facts, model identity, attempts, grounding and map focus |
| `GET /analyst/status` | Configuration/availability hints, no secrets; hosted configured does not mean authenticated |
| `GET /analyst/capabilities` | Unsupported datasets and permitted evidence questions |
| `GET /analyst/regions` | Aggregates of existing E2 scores/components in fixed WGS84 boxes |
| `GET /analyst/coverage?lat=&lon=` | Optional sampled coverage, or explicit unknown |
| `GET /analyst/coverage/example` | Highest positive-score actual thin cell if one exists; otherwise unknown or no candidate |
| `GET /analyst/preview` | Same-origin standalone live test page, via wrapper |

Region boxes chosen as transparent provisional operational definitions (west,south,east,north): east of Tennant Creek = `[134.19,-20.15,135.19,-19.15]`; around Mount Isa = `[138.99,-21.23,139.99,-20.23]`. These boxes are not scientific delineations; they are fixed independently of scores or labels. Include actual extents in responses. The coverage script uses 10 x 10 centre samples per 5 km cell, nearest validity resampling at 500 m, and a predeclared threshold of 0.8 valid fraction. An observed criterion zero is still valid data. Fraction estimates are not exact raster overlap, confidence probabilities, or modifications to E2. If no verified artifact is present, Q8 remains unknown. If none of the cells with a positive score is thin under that rule, do not manufacture one.

## Provider API references

- Groq GPT-OSS 20B: https://console.groq.com/docs/model/openai/gpt-oss-20b
- Groq tool calling: https://console.groq.com/docs/tool-use/overview
- Groq reasoning: https://console.groq.com/docs/reasoning
- Groq limits: https://console.groq.com/settings/limits
- Ollama chat: https://docs.ollama.com/api/chat
- Ollama tools: https://docs.ollama.com/capabilities/tool-calling
- Ollama Qwen3: https://ollama.com/library/qwen3

## Local integration addendum — 5 December 2026

The package was applied to the real `feat/phase-3-map-and-ai-analyst` worktree after a clean
dry-run. The actual repository had the complete Inspect V3 source, so the existing OpenLayers
frontend and Analyst panel were adapted rather than replaced. The Phase 4 wrapper reuses the
canonical API lifespan and mounts the router once.

Local verification found Ollama 0.32.6 reachable with `qwen3:1.7b` already installed. No model
download was needed. The local model's fact-selection output did not satisfy the strict validator,
so the system returned verified deterministic fallback. Groq was not configured. See
`PHASE4_TEST_REPORT.md` for current test counts, transcripts, coverage results and browser limits.
