# V3 copied-cell search contract

This change connects the existing Inspect Copy action to Find a location. It does not add a score export, historical-data lookup, online geocoder or alternate-source fallback. The browser still consumes the existing active adapter and unchanged snapshot data.

## Shared format

`frontend/src/search/cellTransfer.ts` exports the typed `CellReference`, `CellReferenceParseResult` and `CellReferenceResolution` contracts, plus `serializeCellReference`, `parseCellReference` and `resolveCellReference`.

The serializer keeps the original first three lines, including full JavaScript numeric precision:

```text
<cell_id>
Cell centre (WGS84): <latitude>, <longitude>
Model: <model_version>
```

When supplied, it appends these optional identity fields in this order:

```text
Source mode: snapshot|api
Source revision: <source_revision>
Generated at: <ISO timestamp with time zone>
```

`sourceMode`, `sourceRevision` and `generatedAt` are independently optional. Values are preserved; a UI build version is never substituted for scientific model or export identity. Invalid arguments cause serialization to fail, allowing Inspect to report clipboard failure honestly. Inspect's feedback and cancellation implementation is owned by `CellDetails.tsx`; it imports this shared serializer.

The bounded parser accepts the complete app report with LF/CRLF line breaks, with line breaks replaced by spaces, or with those exact line breaks removed. It anchors the entire report and retains the fixed field labels/order. Unknown, duplicated or missing required fields are rejected; the resolver separately rejects coordinates that conflict with the cell ID. It does not extract an ID from pasted prose or JSON. Bare IDs, prefix IDs, named-object searches and the existing separate latitude/longitude fields keep their original search path.

## Validation and source boundaries

The search index now carries the active projection definition, origin, resolution, source mode, model version and optional revision/export identity. Copied fields are checked against that supplied index only:

1. The cell ID must be canonical and present in the active grid.
2. Latitude and longitude must be finite, in their declared order and within global bounds. No swap or clamp is attempted.
3. The existing projection/grid function must map the copied coordinates into the same active-grid ID. Globally valid coordinates outside actual model support and coordinates belonging to another cell are rejected.
4. Every supplied model/source field is validated and compared with the active identity. Source revision and export timestamp strings are compared exactly. An unavailable active revision or timestamp cannot verify a supplied value.

A compatible reference offers **Locate cell** and can be chosen with Enter. A reference with a different or unverifiable supplied identity offers **Locate in current model** with the specific differences and the warning that this does not reproduce a historical score or change the data source. Enter in the query field does not bypass that decision. Clicking the button, or focusing and activating it with the keyboard, is the explicit decision.

Legacy reports without complete source metadata remain useful when their model version matches. Their result visibly states that some source identity is omitted and only the current source result will open. All navigation results use the active cell's stored centre and active model/mode, never a copied score or historical source.

## Paste and accessible interaction

`SearchDialog.tsx` reads raw `text/plain` in `onPaste` before a single-line input can remove newlines. Structured reports are kept intact for parsing and shown as a space-flattened query; typing again clears the retained paste payload. Ordinary names and bare IDs retain normal browser paste behavior. The same parser also handles already-flattened reports entered through other input methods.

Invalid references have local, announced feedback. A valid reference appears as one compact result with its identity status and labelled action. Existing native dialog behavior, focus containment/return, Escape/backdrop dismissal, local object results and the coordinate form remain in place. A loading, failed or absent active index cannot choose a reference. No new App callback, dependency or external asset is required.

## Focused verification

The focused command is run from `frontend`:

```bash
npm test -- src/search/localSearch.test.ts src/search/cellTransfer.test.ts
```

The tests read the real shipped grid centres and metadata without constructing duplicate polygons. They cover positive, zero, tiny-positive and edge cells; legacy and full-identity reports; multiline and both flattened forms; malformed IDs/coordinates/dates, arbitrary prose and duplicate/extra fields; conflicts and unsupported cells; changed or unverifiable source identity; immutability; and an explicitly synthetic API fixture with different membership/version and no network fallback. A separate shifted-origin fixture checks use of the active grid definition. These fixtures are confined to tests and do not change production data.

The final focused run passed **50 tests across two files**: 17 new copy/search contract tests and 33 preserved local-search tests. Its machine-readable evidence is [search-test-results.json](search-test-results.json); the reporting command appends `--reporter=json --outputFile=../docs/phases/p3-inspect-v3/search-test-results.json` to the command above. Whole-tree TypeScript checking also passed before later integration edits; final integrated typecheck/build results belong to the coordinator's review. Browser paste, Copy feedback, source-warning interaction, keyboard behavior and layout are coordinator-owned acceptance checks. Unit tests alone are not claimed as proof of real clipboard interoperability or a full accessibility audit.

## Changed files and preservation

- `frontend/src/search/localSearch.ts`: retain active identity/grid definition in the index; existing local matching remains unchanged.
- `frontend/src/search/cellTransfer.ts`: new serializer, bounded parser and active-grid resolver.
- `frontend/src/search/cellTransfer.test.ts`: new focused contract tests.
- `frontend/src/components/SearchDialog.tsx`: raw paste handling, reference feedback and explicit mismatch action.
- `frontend/src/styles/search.css`: compact reference result/error styles using existing tokens.
- This implementation note and its focused test evidence.

No changes were made by this search slice to scientific source modules, projection mathematics, snapshot JSON, processed Parquets, manifests, scores, model/export timestamps, App selection logic, Analyst behavior or package dependencies. The coordinator's V3 review records final integrated checks and protected-file parity.
