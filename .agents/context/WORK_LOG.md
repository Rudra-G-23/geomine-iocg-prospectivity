# WORK_LOG.md - Append-only discovery log

Purpose: preserve evidence, decisions, failures, AI usage and handoffs across sessions. The coordinator is the single writer; other agents return entries for the coordinator to append. Record real elapsed time only if measured; otherwise write unknown. Do not record secrets, absolute personal paths or raw sensitive metadata.

## Initial entry

- Phase: 0
- Status: instructions prepared; no local dataset inspection or notebook execution performed by these instructions
- Decision: inventory actual files, then execute a small teaching workflow; stop before production implementation
- Evidence: assignment and earlier guide identified in GOAL.md; exact local paths and layer inventory to be established
- Next: repository preflight and data researcher handoff

## Append a new entry per meaningful work unit or handoff

```text
### YYYY-MM-DD HH:MM TZ | Agent role | Work item
Status: completed / partial / blocked
Objective:
Files read (relative paths, source URLs and access date as relevant):
Commands and versions:
Observed evidence (paths, layer IDs, counts, CRS, units, bytes, metrics):
Interpretation and uncertainty (verified vs inferred vs unknown):
Changed/generated files:
Validation performed and actual result:
Resource usage (measured peak RAM, disk, elapsed time or unknown):
Decision and rationale / alternatives:
Blockers and recovery attempted:
AI usage (tool and task; time if measured):
Handoff / next action:
GOAL.md living-state changes:
```
