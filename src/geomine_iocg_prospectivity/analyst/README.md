# Grounded analyst

`planning.py` chooses supported evidence intents; `tools.py` calls allowlisted canonical
API endpoints. `orchestrator.py` obtains evidence, consults configured providers, validates
selection/grounding, and falls back explicitly. `providers.py` owns provider transport;
`grounding.py` verifies numerical support; `schemas.py` and `routes.py` define the API.
`coverage.py` reads verified coverage artifacts inside the API boundary.
`evaluation.py` runs the acceptance suite and records actual provider identity.

Never read raw data directly from a provider tool, execute model-generated code, expose
secrets to the browser, or claim deterministic fallback as live-model success.
[Design history](../../../docs/phases/p3/p3-analyst/PHASE4_IMPLEMENTATION.md) ·
[current operation](../../../docs/engineering/OPERATIONS.md).
