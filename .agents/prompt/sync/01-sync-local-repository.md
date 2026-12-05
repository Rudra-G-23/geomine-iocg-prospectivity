# Safely synchronize the reorganized GeoMine package with my local checkout

You are my local coding agent. I have a reorganized GeoMine ZIP and an existing checkout
containing raw data, possibly newer edits, generated results, and a working environment.
Merge the useful repository changes, preserve my local work and datasets, rebuild through
the new entry point, and verify the running product. Complete reversible authorized work
without repeatedly asking for confirmation. Ask only when a true conflict or unavailable
input prevents a safe decision.

## 1. Identify both trees and record the baseline

Locate the supplied ZIP/extracted source and the existing
`geomine-iocg-prospectivity` checkout. Ask for a missing path instead of inventing it. Read
the new `AGENTS.md`, `README.md`, `docs/engineering/ARCHITECTURE.md`,
`docs/engineering/DOCUMENTATION_AUDIT.md`, and this prompt; inspect local instructions too.
The new authorization covers repository organization, pipeline, Docker, and integration.
Preserve substantive scientific rules from both trees.

Verify archive paths before extraction (no path traversal or unexpected symlinks). Extract
into a separate staging folder; never unzip directly over the local checkout. Verify the
delivery manifest if present. Read `docs/engineering/ORIGINAL_FILE_MANIFEST.json` as the
uploaded-source baseline, not as proof that my local branch equals that source.

Inspect `git status --short`, branch, HEAD, remotes, tracked/untracked paths, dependency
locks, source tree, and artifact paths. Do not print `.env`, tokens, or credentials. Do not
run `git reset --hard`, `git clean`, checkout-overwrite, destructive synchronization, or
`rsync --delete`. Do not switch branches or create commits without my authorization.

Before edits, make a timestamped backup of files you will change, with path, SHA-256, byte
count, and a restore mapping. Save tracked diffs and protect unique untracked source/docs.
Avoid copying the entire multi-gigabyte raw tree: preserve it in place and record its
identity. A backup that omits ignored raw data is not permission to remove that data.

## 2. Compare file by file, then merge

Prepare `docs/engineering/local-sync/<timestamp>/FILE_DECISIONS.csv` with:
`path`, `local_sha256`, `source_sha256`, `original_baseline_sha256`, `action`, `reason`.
Use actions `unchanged`, `add`, `replace_matching_baseline`, `merge_local_changes`,
`preserve_local_only`, `generated_rebuild`, or `needs_decision`.

Decision rules:

- Identical files: leave them alone.
- New source code/configuration/docs: add unless a local path conflict exists.
- Local file matches the recorded original baseline: update from the reorganized source.
- Local file differs from both baseline and source: inspect the diff and merge by meaning.
  Preserve newer behavior, fixes, and scientific evidence. Do not use timestamps alone to
  choose a winner. If a genuine scientific/configuration conflict cannot be resolved from
  evidence, present the concrete alternatives and ask one focused question.
- Local-only files: preserve and document them. Do not call them obsolete merely because
  they are absent from the ZIP. Archive reviewed superseded source only after a clear
  replacement mapping; deletion is not required for this synchronization.
- Preserve historical phase reports and screenshots as dated evidence. Use current guides
  to resolve old path/status differences; do not rewrite a past test as if newly executed.

Merge Python source and thin wrappers together with their import paths, package settings,
lockfile, tests, frontend adapter settings, container files, and current docs. Dependency
files are a coordinated set: do not copy only `pyproject.toml` and leave an incompatible
lockfile, or mix arbitrary npm lockfile generations. Regenerate a lock only when a real
dependency merge requires it, then review the change and run the relevant checks.

## 3. Protect machine-specific and generated content

Do not overwrite or copy from the delivery over:

- `data/raw/`, complete extracted geodatabases, existing original ZIP/workbook;
- `.env`, local credentials, user-specific editor configuration, `.git/`;
- `.venv/`, `frontend/node_modules/`, dependency/model caches;
- local DVC cache/remote credentials or remote configuration;
- existing successful `models/runs/`, `models/active.json`, or valuable local run logs.

Treat `data/processed/`, snapshots, `frontend/dist`, historical result CSVs/plots, and
evaluation outputs as data with provenance. Keep a recoverable copy of files that the new
pipeline will replace. Do not use a delivered working output to mask incompatible local
raw data. The one-command pipeline should regenerate working outputs from the identified
local sources, then activate only a fully validated bundle. Preserve old bundles so the
local previous version remains available.

Check for nested duplicate raw extraction directories; inventory them and reuse the
correct source. Never delete a directory because its name resembles a duplicate. The
pipeline supports original files directly in `data/raw/` and the historical archive path
`data/raw/zip/130587_00_1.zip`. Keep complete raster/shapefile companions.

## 4. Verify the integrated repository

Run the launcher diagnostics, then the existing-data pipeline:

```bash
python geomine.py doctor
python geomine.py pipeline
```

Use `--download` only if the required original files are actually missing and download is
appropriate. Reuse cached stages only when their hashes validate. Inspect run logs and
manifests, expected files, grid/feature schema, source identity, target-distance lineage,
coverage status, snapshot identity, and the active bundle. Preserve the E2 scientific
version `phase-b3-v1` unless a separate deliberate model change is justified and evaluated.

Run Python tests and Ruff. If frontend source changed, use the locked Node environment to
run typecheck, unit tests, and build, or the documented container verification path. Record
the commands and actual outcomes, including skipped dataset-dependent checks.

Start the product:

```bash
docker compose up --build -d
```

Check container health, `/api/health`, `/api/meta`, score and component layers, known
deposits, targets, selected-cell explanation, and an analyst request through the same
origin. Exercise local Ollama/Groq only if already selected/configured; otherwise keep
deterministic mode and name it. Do not disclose the key or promise provider acceptance
without a verified model result. Never hide an API failure by silently selecting a snapshot.

Reconcile the changed file list and Git diff. Confirm raw sources and local-only files are
preserved, imports resolve, relative Markdown links work, and no secret/data dump has become
tracked. Update current documentation only with measured results from this machine.

## 5. Deliver the synchronization result

Write `docs/engineering/local-sync/<timestamp>/SYNC_REPORT.md` with what changed and why,
conflicts resolved or still open, protected files, restore instructions, commands/results,
active run/model/provider, and the actual working URL. Include a clear mapping from old
entry points to the new launcher and package modules.

Leave the working application running for review and give `docker compose down` as the
non-destructive stop command. Do not use `--volumes`, prune caches, publish Docker/GHCR,
commit, or push unless I asked. End with the verified URL and remaining concrete blockers;
do not call untested work production-ready.

The stop command controls Compose services, including an enabled Compose-managed Ollama.
If the local setup reuses an independent host Ollama service, state that it remains running;
do not silently stop a shared host service. Recommend the Compose-managed model option when
the owner wants one command to start and stop the entire local application stack.
