#!/bin/sh

set -e

export AKIGUMO_ROOT="/workspace"
export PYTHON_BIN="/workspace/python/.venv/bin/python"

cd "$AKIGUMO_ROOT"

echo "==> Building Contracts"

npm run build:contracts

echo "==> Starting Akigumo development services"

exec npx concurrently \
    -n backend,frontend,worker \
    -c blue,green,yellow \
    "npm run dev:backend" \
    "npm run dev:frontend" \
    "npm run dev:worker"
