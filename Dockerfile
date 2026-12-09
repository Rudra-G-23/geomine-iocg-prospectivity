# syntax=docker/dockerfile:1
# The image contains application code. Versioned scientific artifacts are mounted at runtime.
FROM node:24.22.3-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530 AS frontend-build
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY frontend/ ./
ENV VITE_DATA_MODE=api VITE_API_BASE=/api
RUN npm run build

FROM python:3.13-slim-bookworm@sha256:f0fa218d5b06f9b9235024fa061cde2cb141f726de52134471053d2d9b5324a3 AS python-deps
COPY --from=ghcr.io/astral-sh/uv:0.13.9@sha256:d3b601f0c7b118bc1753febf7c41cc80981df678445e0254284eecf84db79a7d /uv /uvx /bin/
WORKDIR /app
ENV UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never
COPY pyproject.toml uv.lock README.md ./
COPY src/ ./src/
RUN --mount=type=cache,target=/root/.cache/uv uv sync --frozen --no-dev --no-editable

FROM python:3.13-slim-bookworm@sha256:f0fa218d5b06f9b9235024fa061cde2cb141f726de52134471053d2d9b5324a3 AS runtime
LABEL org.opencontainers.image.title="GeoMine IOCG prospectivity" \
      org.opencontainers.image.description="Explainable geoscience map and grounded analyst" \
      org.opencontainers.image.source="https://github.com/Rudra-G-23/geomine-iocg-prospectivity"
RUN apt-get update \
    && apt-get install -y --no-install-recommends libexpat1 libgomp1 libstdc++6 ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 10001 geomine \
    && useradd --uid 10001 --gid geomine --create-home geomine
WORKDIR /app
# Application and venv are read-only at runtime. Keep them root-owned and readable;
# recursive chown after COPY creates a second filesystem layer of the whole venv.
COPY --from=python-deps /app/.venv /app/.venv
COPY --from=frontend-build /build/frontend/dist ./frontend/dist
COPY deploy/healthcheck.py ./deploy/healthcheck.py
RUN mkdir -p data/processed models docs/phases/p1/phase-b3
ENV PATH="/app/.venv/bin:$PATH" \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    MPLBACKEND=Agg \
    MPLCONFIGDIR=/tmp/matplotlib \
    GEOMINE_ROOT=/app \
    GEOMINE_ANALYST_PROVIDER=deterministic \
    OMP_NUM_THREADS=1 \
    OPENBLAS_NUM_THREADS=1 \
    POLARS_MAX_THREADS=2
USER geomine
EXPOSE 8000
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
    CMD ["python", "/app/deploy/healthcheck.py"]
CMD ["python", "-m", "uvicorn", "geomine_iocg_prospectivity.web_app:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1", "--no-proxy-headers"]
