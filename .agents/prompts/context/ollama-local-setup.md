# GeoMine local Ollama setup — coding agent runbook

Goal: enable the grounded Analyst on this computer without requiring a hosted key. Work from the current repository; read AGENTS.md, deploy/README.md, compose.yaml and .env.example. Preserve the evidence-only mode and scientific data. Do not expose secrets, run untrusted remote scripts, install software, bind a service publicly, or download model weights without explicit approval.

## 1. Detect before changing anything

- Identify OS, WSL/Windows/native Linux boundaries, CPU architecture and free RAM, free disk and optional GPU. Use `uname -a`, `free -h`, `df -h .`, `command -v ollama`, `ollama --version`, `ollama list`, `docker version`, and `docker compose version` where appropriate. On Windows use equivalent PowerShell commands (`Get-Command ollama`, `Get-CimInstance Win32_ComputerSystem`, `Get-PSDrive`, `wsl --list --verbose`). Report only useful aggregate system facts.
- Determine whether GeoMine runs natively, in Docker Desktop/WSL2, or on a remote machine. Check `OLLAMA_BASE_URL` without printing .env or any key. Verify the configured endpoint with `curl --fail --max-time 5 http://127.0.0.1:11434/api/tags` on the host, and from the app container if applicable. Do not assume the container's localhost is the host.
- Prefer an existing installed compatible model with reliable tool calling and structured outputs. If none exists, propose the existing project default `qwen3:1.7b` as a small CPU-oriented starting point. Report disk/RAM overhead and quality limitations; do not promise fit or model accuracy. On an 8 GB computer limit Ollama to one loaded model and one parallel inference, with modest context; account for WSL, browser and GeoMine memory before proceeding.

## 2. Offer the appropriate commands and request approval for changes

For existing native Ollama, if the service is not running:

```sh
ollama serve
# separate terminal, only if the model is absent and user approves:
ollama pull qwen3:1.7b
ollama list
```

If Ollama is not installed, use https://ollama.com/download and the platform-specific official instructions. Do not silently install it. On Docker Desktop, first try the configured `http://host.docker.internal:11434` from the app container. If inaccessible, explain the host binding/firewall issue; don't expose the port to the LAN or disable security controls. As an isolated alternative use the existing Compose profile (after approval for downloads):

```sh
OLLAMA_BASE_URL=http://ollama:11434 docker compose --profile ollama up -d app ollama
# only after confirming the service is healthy and model is absent:
docker compose --profile ollama run --rm ollama-pull
```

For a persistent Docker configuration, guide the user to set `OLLAMA_BASE_URL=http://ollama:11434` and `OLLAMA_MODEL=qwen3:1.7b` in their local ignored .env; do not overwrite unrelated values. The existing optional pull service may download weights; avoid `up` of all services without approval. Keep keys out of Git and command output.

## 3. Verify and report

1. Confirm `/api/analyst/status` from the actual GeoMine origin returns `ollama_reachable: true` and the selected tag in `ollama_models`. The browser only detects models served by this endpoint, not arbitrary laptop files.
2. In Settings > AI & providers, refresh, choose the detected tag and use the installed model. The first actual question may load the model. A successful list request is not proof of inference.
3. Test a real supported question against the current data, verify provider/model and grounding. If a provider fails, report the actual error/fallback; never fabricate a successful model response. Verify Inspect > Explain this cell without an LLM still works.
4. If any precondition is missing (model, RAM, endpoint, datasets), stop at a clear next action. Summarize commands run, changed files, elapsed test results and memory observations; do not claim actual provider success unless verified.
