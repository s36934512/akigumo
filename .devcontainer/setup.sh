#!/bin/bash

set -e

echo "==> Setting up Node.js environment"

npm install -g npm@12.0.2
hash -r

echo "==> Checking Node.js environment"
node --version
npm --version



# Node.js Workspaces
echo "==> Installing Node.js dependencies"

cd /workspace
npm ci

# Backend
echo "==> Setting up Backend"

node backend/entrypoint.js npm run prisma:generate --workspace backend
node backend/entrypoint.js npm run prisma:migrate --workspace backend

# Python
echo "==> Setting up Python environment"

cd /workspace/python
uv sync

echo "==> Akigumo development environment is ready"
