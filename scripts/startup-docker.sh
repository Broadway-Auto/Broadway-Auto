#!/usr/bin/env bash
set -euo pipefail

# Repo root = directory containing docker-compose.yml
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${REPO_ROOT}"

# Wait for Docker daemon (Docker Desktop can start after login)
export DOCKER_DEFAULT_TIMEOUT="${DOCKER_DEFAULT_TIMEOUT:-120}"
elapsed=0
until docker info >/dev/null 2>&1; do
  if (( elapsed >= DOCKER_DEFAULT_TIMEOUT )); then
    echo "Docker did not become ready within ${DOCKER_DEFAULT_TIMEOUT}s" >&2
    exit 1
  fi
  sleep 2
  elapsed=$((elapsed + 2))
done

if [[ ! -f docker.env ]]; then
  echo "Missing ${REPO_ROOT}/docker.env — copy from docker.env.example and configure." >&2
  exit 1
fi

# Pull/build if needed and start detached
docker compose up -d --build