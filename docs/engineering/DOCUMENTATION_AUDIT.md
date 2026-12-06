# Repository and documentation audit

**Source:** uploaded `geomine-pharse3-map-and-analyst.zip`. **Review date:** 5 December 2026.
This audit addresses the repository's organization, reproducibility, input/output links,
entry points, documentation conflicts, and delivery workflow. It distinguishes the supplied
historical scientific evidence from fresh execution results in [VERIFICATION](VERIFICATION.md).

## Review scope and traceability

The original ZIP contains **561 files and 99 Markdown documents**. The Markdown corpus is
1,240,060 bytes before edits. All 99 files received a full-text structural/path/chronology
scan; the current entry documents, phase decisions, model selection/metrics, data lineage,
API contracts, map integration record, and analyst evaluation were reviewed together with
the supplied 10-page take-home brief and 3-page job description. This is not a new external
fact-check of every general-geology statement in the long learning guide.

[The complete document index](DOCUMENT_INDEX.md) accounts for every supplied Markdown file.
[The CSV inventory](DOCUMENT_REVIEW_INVENTORY.csv) preserves original SHA-256, size, title,
category, duplicate relationships, path issues, and review disposition.
[The original-file manifest](ORIGINAL_FILE_MANIFEST.json) covers all payload files and the
source ZIP hash for local synchronization.

## Findings and changes

| Finding in the supplied source | Why it mattered | Current treatment |
|---|---|---|
| Reusable work was split between substantial scripts and package modules. | New contributors could not reliably identify the authoritative implementation or execution order. | Package pipeline modules own reusable behavior; old script names remain compatibility entry points. |
| There was no single supported complete build command. | Running one phase could leave later distances, coverage, snapshot, or API inputs stale or absent. | The launcher executes ordered stages, records input/output identity, validates serving artifacts, and publishes a build. |
| Working data, DVC pointers, manifests, and browser data had different availability. | The README described a local snapshot and Parquets that were absent from this source ZIP; no shared DVC remote could recover them. | Raw-data rebuild is explicit. Generated outputs and validated serving bundles are distinct from source code. |
| Outer archive extraction alone is insufficient. | The actual GA package also contains nested ZIPs with TIFF and Shapefile counterparts used by the pipeline. | Raw preparation handles the official structure and reuses/preserves original files. |
| Docker only copied selected Parquets into an API-only image and started the older API entry point. | A clean source checkout could not build that image without local data, and the UI/analyst were not one application. | Same-origin web wrapper, frontend build, runtime artifact mounts, analyst entry point, Compose health checks and one start/stop workflow. |
| Current docs referenced moved map/analyst folders and a missing root `README_PHASE4.md`. | Navigation and setup instructions no longer matched the actual source tree. | Clean current guides, explicit old-to-current path map, 29 repaired historical Markdown navigation links, and archived former root guides. |
| Old phase instructions still said training/API/analyst work was unapproved or absent. | Agents and readers could mistake a dated checkpoint for the current task scope. | Current `AGENTS.md` names the new user authorization; historical prompts remain dated specifications. |
| Model identity did not distinguish a scoring version from a build or image. | Future changes could mix outputs or label unchanged science as a new model. | Separate scientific version, build ID, container identity, preserved bundles, validated activation and restart semantics. |
| Analyst report and JSON summary used inconsistent “model used” language. | Historical deterministic responses could be counted as LLM usage. | Preserve historical JSON, explain the ambiguity, and count only accepted actual model-provider responses in new evaluation code. |
| The root README mixed installation, long integration history, stale paths, and repeated status claims. | The actual user journey was hard to follow. | Short primary workflow, collapsible details, full setup/sync instructions under `.agents/prompt/`, and folder guides. |
| Demo video, Pages publication, and registry image were plans rather than supplied releases. | A plausible-looking link or badge could falsely imply an available deployment. | Explicit pending/planned status, a video outline and story/publication guide, optional future GHCR workflow without claiming publication. |

## Documentation hierarchy

Current operational authority is the root README and `docs/engineering/` guides, constrained
by the user's current request and the scientific rules in `AGENTS.md`. A new user's setup
does not require reading every historical phase prompt. The current public-facing story is
under `docs/product/`.

`docs/phases/` retains the actual sequence of hypotheses, approvals, negative results,
integration reports, screenshots, and tests. Old notes such as “live analyst not implemented”
remain true descriptions of their earlier phase. They must not override later implementation
evidence or be silently rewritten as if the earlier work already included new features.

The new `.agents/prompt/setup/` and `.agents/prompt/sync/` paths follow the requested singular
`prompt` convention. The old plural `.agents/prompts/` tree is retained as historical work.
No phase prompt is deleted merely to make the directory look shorter.

## Link repair and retained duplicates

The supplied files contained moved/incorrect local links. Twenty-nine resolvable navigation
links in retained documents were repaired without altering the scientific conclusions.
[The repair record](DOCUMENT_LINK_REPAIRS.json) lists every source link and destination.
The rewritten root README additionally removes eight obsolete navigation references.
Links to generated data may remain absent until the pipeline runs; archived source copies
retain their original text and are not supported setup guides.

Three exact duplicate groups were found:

- Phase 3 map build prompt and its copied merge specification.
- Phase 1A scientific assumptions under the earlier and newer phase subdirectories.
- Phase 1A report under the earlier and newer phase subdirectories.

They are retained with duplicate relationships in the inventory. Removing a duplicate
without understanding notebook links, historical instructions, or provenance would create
more risk than a clearly indexed historical copy. The active implementation does not depend
on selecting one of these documents at runtime.

## Scientific facts that organization does not change

- E2 is a relative geological ranking, with 28,040 zero-score cells in the supplied record.
  The expanded logistic models did not establish stable transfer. The current serving
  selection remains a development decision, not an independent final validation.
- The regional footprint and permitted proxy usage follow the recorded reviewer
  clarification. GA output maps and deposit-derived predictors remain excluded.
- The known-deposit overlay, covered deposit records, positive cells, and all-commodity
  distance reference set are different populations. They must not share a misleading count.
- The workbook datum remains assumed. A 5 km sensitivity result does not prove datum identity.
- Historical analyst results are 9 pass / 0 fail / 1 blocked. A grounded deterministic
  fallback is valuable operational behavior, but it does not prove the LLM acceptance
  requirement has been satisfied. Q8 must not be manufactured by labelling a normal cell thin.

[The compact report](../../REPORT.md) links each result to its retained evidence.

## Delivery boundary

The organization supports continued product development: repeatable build, coherent source
ownership, API/UI integration, preserved versions, clear failure states, and a local sync
process. It is not a claim of scientific readiness for commercial exploration decisions,
public-service security hardening, a measured sub-30-minute runtime on every laptop, or zero
errors on an untested machine.

The ZIP does not push or update the owner's remote repository. Use the
[synchronization prompt](../../.agents/prompts/sync/01-sync-local-repository.md), review the
local result, and publish only when explicitly requested. The README's fresh-clone workflow
applies to a branch containing this delivery. Current test, raw-data, browser, and Docker
evidence is reported separately in [VERIFICATION](VERIFICATION.md).
