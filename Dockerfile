FROM python:3.13-slim
WORKDIR /app
RUN pip install --no-cache-dir uv
COPY pyproject.toml uv.lock README.md ./
COPY src ./src
RUN uv sync --frozen --no-dev
COPY data/processed/phase-b3/phase_b3_cells.parquet data/processed/phase-b3/phase_b3_deposit_distances.parquet data/processed/phase-b3/phase2_distance_manifest.json ./data/processed/phase-b3/
COPY data/processed/phase-1b/phase1b_deposit_audit.parquet data/processed/phase-1b/phase1b_manifest.json ./data/processed/phase-1b/
COPY docs/phases/p1/phase-b3/results/manifest.json docs/phases/p1/phase-b3/results/metrics.csv ./docs/phases/p1/phase-b3/results/
COPY docs/phases/p1/phase-b3/feature_config_v1.json ./docs/phases/p1/phase-b3/
EXPOSE 8000
CMD ["uv", "run", "--no-sync", "uvicorn", "geomine_iocg_prospectivity.api:app", "--host", "0.0.0.0", "--port", "8000"]
