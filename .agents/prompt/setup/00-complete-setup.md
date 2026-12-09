# Complete GeoMine installation and first run

You are my coding agent. Set up GeoMine from the repository or the reorganized ZIP, prepare
the real data, and launch the application. Continue through verification and report the
working web URL. Do the work, not just a list of commands. Preserve existing work and reuse
already installed software, downloaded data, model files, and environments.

## 1. Locate the project and discover the machine

Repository: `https://github.com/Rudra-G-23/geomine-iocg-prospectivity.git`.
Integration branch: `feat/phase-3-map-and-ai-analyst`.

Inspect the current folder, OS, architecture, available Python, Git, Docker/Compose, disk,
RAM, and existing checkout before changing anything. On Windows, prefer the existing WSL2
Linux environment when available. Do not assume my home directory, invent a path, or create
a duplicate checkout if I already supplied one. If no checkout exists, clone the branch
above into a sensible project folder. If I supplied the reorganized ZIP, extract it safely
and use that folder, or follow `../sync/01-sync-local-repository.md` to merge it into my local
checkout. The remote branch may still predate this delivery: verify `geomine.py` and
`compose.yaml` exist; do not pretend the old branch has the new workflow.

Read `AGENTS.md`, `README.md`, `docs/engineering/ARCHITECTURE.md`, and
`docs/engineering/OPERATIONS.md` from the actual project. Inspect Git status without
displaying secret file contents. Use the lockfiles as the dependency authority.

## 2. Ask only for the missing setup choices

Ask these together if the answers are not already known:

1. Data: reuse existing files, download the two official files, or wait for manual placement
   into `data/raw/`? Prefer reuse, otherwise the official download.
2. Analyst: verified deterministic responses with no LLM, a local Ollama model, or the
   currently supported Groq API? Explain that deterministic mode runs the application but
   does not demonstrate live LLM acceptance. For low-memory hardware, do not download or run
   a larger model without choosing it with me.
3. For a local LLM, recommend Ollama under Compose so the same start/stop commands control
   both the application and model service. An existing host Ollama installation is an
   optional reuse choice; explain that Docker shutdown will not stop that independent
   service. Discuss the container's download/disk requirements before duplicating a model.

Do not ask me to paste API keys into chat. For Groq, guide me to enter `GROQ_API_KEY` locally
in the ignored `.env` file or a local environment variable. Verify only whether a value is
set. Never echo, photograph, log, transmit to another service, or commit the value. Preserve
unrelated keys and all existing `.env` values. Do not write a backend secret to a `VITE_`
variable. If no provider choice is available, proceed with deterministic mode and clearly
report that choice instead of blocking the map.

## 3. Establish prerequisites

The launcher needs Python 3.10+; it provisions the project Python 3.13 environment and locked
dependencies. Use `python3` if `python` is not available. Git and Docker with the Compose plugin (v2 or newer) are
separate host prerequisites. The frontend Node toolchain is built in Docker.

Verify `docker version` can contact the daemon and `docker compose version` succeeds. If
Docker is absent, consult the current official instructions for the detected OS before
installation. Carry out installation already authorized by my setup request where the
environment permits it. Ask for an administrator action or restart only when necessary,
explain the exact blocker, and continue automatically after it is resolved. Do not
repeatedly request approval for ordinary local setup. Do not run arbitrary installation
scripts from third-party blogs. Do not weaken socket permissions to bypass Docker access.

Check available disk before extracting the dataset or downloading Ollama. The observed raw
tree from the public-source build is about 5.3 GB, including original and nested archives;
allow additional environment/image/model space. Do not promise a particular runtime or RAM
usage on my machine before measuring it. Keep heavy GIS/model jobs serial.

## 4. Obtain immutable inputs and configure the analyst

Required original files:

- `data/raw/130587_00_1.zip`:
  `https://d28rz98at9flks.cloudfront.net/130587/130587_00_1.zip`
- `data/raw/149917_01_1.xlsx`:
  `https://d28rz98at9flks.cloudfront.net/149917/149917_01_1.xlsx`

The historical `data/raw/zip/130587_00_1.zip` is supported. Reuse complete existing
extractions. Do not overwrite raw files or flatten `.gdb` directories. If browser-renamed
files are present, verify their identity and make an intentional copy under the expected
name rather than guessing. For automatic acquisition, `python geomine.py pipeline --download`
enables the local Git hooks and fetches missing originals only. Hook setup is best-effort:
a source ZIP without Git metadata or conflicting hook configuration can still run the pipeline.

Use `.env.example` and `deploy/README.md` for the actual supported environment keys:

- Deterministic: `GEOMINE_ANALYST_PROVIDER=deterministic`.
- Groq: set `GEOMINE_ANALYST_PROVIDER=groq` and enter the key privately; keep the model name
  configurable and verify provider availability rather than assuming an account works.
- Ollama in Compose: `GEOMINE_ANALYST_PROVIDER=ollama`, `COMPOSE_PROFILES=ollama`, and
  `OLLAMA_BASE_URL=http://ollama:11434`. Review the current model configuration and helper
  service in the Compose file; do not download a second model silently.
- Existing host Ollama: use the host URL documented for Docker in `deploy/README.md`.
  Verify connectivity from the container; `127.0.0.1` inside the app container is not the
  host service. Do not expose an unauthenticated host model server to the public Internet.

## 5. Build all data artifacts with one command

From the repository root, run one of:

```bash
python geomine.py pipeline --download
```

```bash
python geomine.py pipeline
```

The second command is for already supplied raw files. Use the launcher instead of manually
calling phase scripts in an improvised order. Inspect failures at their source; fix setup
or path issues without changing scientific rules just to obtain a passing result. The
pipeline must validate its outputs before activating a bundle. Verify the run manifest,
selected model identity, source hashes, and `models/active.json`. A failed stage must not
replace the previously active serving build. Keep historical model and evaluation records.

Do not force a successful result by copying stale reports from another build. Do not
relabel the scientific configuration when only the packaging changes.

## 6. Start the entire application

```bash
docker compose up --build -d
```

Read `docker compose ps` and the relevant service logs. Wait for health/readiness within a
bounded time; report a concrete problem instead of waiting forever. Default URL:
`http://localhost:8000`. Use the configured port if `.env` overrides it.

Check the real running service and frontend:

- `/api/health`, `/api/meta`, and `/api/docs` respond as expected and agree on model identity.
- A score layer, the deposit overlay, targets, and a clicked explanation load in the map.
- The Cloncurry `(-20.70, 140.50)` and Tennant Creek `(-19.65, 134.19)` coordinates resolve
  against this build; report its actual values without hardcoding a promised score.
- `/api/ask` returns evidence and provider/fallback identity. Exercise the chosen provider.
  A reachable provider whose output was rejected is a fallback result, not model acceptance.
- Unsupported drilling, current prices, and discovery probabilities are refused honestly.

Run the documented tests and analyst evaluation where the setup environment supports them.
Keep new evaluation output separate from historical transcripts. Question 8 requires actual
thin-coverage evidence; an honest absence/unknown result must not be marked passed by
inventing a thin cell. Docker success cannot be claimed from a configuration check alone.

## 7. Finish with a useful handoff

Leave the verified app running unless I asked otherwise. Give the exact clickable web URL,
active run/model identity, provider actually used, tests performed, and any concrete
remaining blocker. If the browser is unavailable, distinguish HTTP checks from UI checks.
Do not claim a complete live LLM evaluation merely because fallback answers are grounded.

Give this stop command:

```bash
docker compose down
```

This preserves the raw data and persistent model downloads. Do not add `--volumes` or run a
prune command as ordinary shutdown. It stops the Compose services, including Compose-managed
Ollama when enabled; it does not stop an independently running host Ollama service. If that
optional host route was selected, state the distinction and do not stop another workflow's
model server without authorization. Do not push Git commits, publish a container, or enable
public hosting unless I explicitly request those actions. GHCR publication and GitHub Pages
are separate later steps.
