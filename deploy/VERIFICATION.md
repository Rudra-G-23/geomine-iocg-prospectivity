# Deployment and frontend verification

Observed on 2026-12-05 in the reorganization workspace. This record complements the
[complete verification report](../docs/engineering/VERIFICATION.md).

| Check | Observed result | Scope |
|---|---|---|
| Locked frontend install | Pass; `npm ci` installed 73 packages | Node 24.22.3 / npm 11.19.1. |
| TypeScript | Pass | `npm run typecheck`. |
| Real-data frontend suite | **175 passed across 11 files; no skips** | `npm run test:integration`, 6.35 seconds, generated real snapshot. Transport contract tests use explicitly synthetic responses. |
| Production frontend build | Pass; 329 modules | `npm run build`, API mode default. Compiled source, not hand-edited output. |
| Fresh checkout without snapshot | Independent tests run; real-data checks explicitly excluded/skipped | `npm run test:integration` refuses a missing snapshot. An incomplete present snapshot is an error. |
| Compose schema | Pass | Both YAML files against the official Compose JSON schema. |
| Actual Compose interpolation/merge | Pass | Official checksum-verified standalone Compose v5.8.1 rendered default, optional Ollama and registry configurations. |
| Container image references | Verified | Official Docker Hub/GHCR manifests returned HTTP 200; build stages pinned by digest. |
| Workflow references | Verified | Official GitHub refs/commits returned HTTP 200; external Actions pinned by SHA. |
| Docker image build and containers | **Not run here** | No Docker daemon. A valid configuration and verified image references do not establish successful image startup. |
| Hosted provider and optional Ollama containers | **Not run here** | No configured hosted provider test or Docker runtime. |
| Fresh browser visual interaction | **Not verified here** | Compilation, data contracts and static React render tests are not a browser click-through test. |

The first complete frontend run found two portability problems. A ZIP without `.git`
exported null source provenance, which broke copy-cell references; exports now have an
honest content digest and the interface treats older null provenance as unknown. One
serialization test asserted a reference centroid bit-for-bit across projection-library
versions; it now checks exact round-trip preservation of the actual exported number and
checks the independent geographical reference within 1e-12 degrees. No scientific score
or coordinate was changed to satisfy the test.

Other fixed integration gaps: Docker previously started only the pre-Analyst API and copied
missing data into its image; it now builds the real frontend and starts the combined app.
API mode is the interface default. Provider controls respect the server's configured default,
model identity checks compare matching releases and bundle hashes, and measured coverage
is advertised only when the API marks it measured.

Exact image/action verification URLs, hashes and Compose cases are in
[reference-verification.json](reference-verification.json). The manual full integration workflow
is the remaining place to verify the actual image on a machine with a Docker daemon.
