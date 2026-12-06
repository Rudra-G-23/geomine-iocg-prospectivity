# V2 Analyst simplification

Status: implemented presentation refinement; scripted data-binding tests pass. Integrated browser/build checks belong to the V2 review, not this note. No live AI or live API acceptance is claimed.

## Changes

- The compact header reads **Analyst · Prepared demo**. Snapshot mode identifies saved project results; API mode identifies the active local API. Both explicitly say that live AI is not connected. This removes the prior unconditional saved-data description in API mode.
- A small context chip shows the cell used for the next question. **Clear** removes only Analyst context; **Use selection** restores the current map selection as question context. Existing replies keep their captured cell, model, data mode and source metadata.
- **Examples (10)** exposes all original prepared questions. Opening it focuses the first question; Escape closes it and returns focus to its button. Choosing a question sends it directly and returns focus to the composer. The three starting suggestions are **Explain Cloncurry**, **Show five candidates**, and **Model checks**.
- Answers show their actual answered context, direct finding, one evidence visual/list and one primary action. Extra explanation paragraphs and secondary actions move into **Evidence & limitations**, alongside exact source fields/paths, captured model/revision/export metadata, canonical evidence, full saved-candidate values/reasons, and recorded project limitations.
- Material limits remain visible: saved-run status/rules and the 1,069-record all-commodity distance reference; unknown thin coverage; development-validation limits; unavailable datasets; different GA units and absent component-attribution tooling. The zero-component explanation remains next to the score.
- Candidate answer rows retain actual stored ranks, IDs, scores and distances in a compact list. Each row selects its actual map location. Precise coordinates, stored score/distance values and complete geological reasons remain in the disclosure.
- All controls use the shared navy/neutral product tokens. The Send and primary-action hover states explicitly retain white foregrounds on the shared darker accent. Essential text remains at least 12 px. Conversation content scrolls in one panel; expanded evidence no longer adds a second short scrolling area.

## Preserved boundaries

The deterministic resolver, frozen-context types, data adapters, source tables, snapshot, geometry and tests were not edited. All ten scenario IDs, original full questions and documented exact aliases remain available; only two short labels and the three-item starting-suggestion list changed. New short labels are also exact aliases through the existing registry. Unsupported questions still use the existing truthful fallback; no fuzzy matching or LLM behavior was introduced.

`EvidenceVisuals.tsx` and its public props were left unchanged. The optional product explanation still starts static, retains printed values, runs finite 1.8-second emphasis, offers Replay/Stop, respects reduced-motion state, and cancels when its cell/active state changes. The Analyst still remounts that visual when the map selection changes so motion stops without replacing old answer values. These are source-preserved behaviors; actual browser preference emulation must be reported separately.

Files changed for this bounded presentation task:

- `frontend/src/components/AnalystPanel.tsx`
- `frontend/src/analyst/scenarios.ts`
- `frontend/src/styles/analyst.css`

## Focused verification

From `frontend/`, `npm test -- src/analyst/analyst.test.ts` passed **23 tests** in **1.69 seconds**. The preserved checks cover all ten source-bound scenarios, exact aliases, unsupported-text no-fetch behavior, saved/API capability guards, missing/zero/tied-value distinctions, immutable context, separate GA units, source/version failures, abort handling and the static product explanation. `npm run typecheck` passed. No production build or browser session was started by this task while the coordinator integrated the other panels.

The processed-data review is maintained separately in [DATA_USAGE.md](../../../../../data/DATA_USAGE.md), with its full [machine-readable audit](../../../../../data/DATA_USAGE_AUDIT.json). Section 14 remains a roadmap; the additional source tables do not enable new Analyst answers or browser capabilities.

## Final integration addendum — 4 December 2026

The unchanged-visual statement above describes this agent's original bounded task. Later integration corrected tiny positive values in `EvidenceVisuals.tsx` and Inspect through the shared `evidence-format.ts` formatter: a real positive value below 0.001 now displays **<0.001** while true zero remains **0.000**, with precise values retained. This does not change the resolver, stored values or optional motion contract. The final review and `motion-follow-up-final.json` record actual Replay/Stop, static-value and finite-completion checks; true reduced-motion preference emulation was unavailable.
