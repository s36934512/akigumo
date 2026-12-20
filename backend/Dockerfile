# Build stage
FROM node:22-bookworm-slim AS build

WORKDIR /app

# Install OpenSSL for Prisma
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

# Workspace manifests
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json

RUN npm ci --workspace backend

# Required source
COPY backend/ ./backend/

# Prisma generation
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build

RUN npm run prisma:generate --workspace backend
RUN npm run build --workspace backend


# Production runtime
FROM node:22-bookworm-slim AS runtime

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV AKIGUMO_ROOT=/app

# Prisma needs OpenSSL. The archive processor runs the Python extractor locally.
RUN sed -i 's/^Components: main$/Components: main non-free/' /etc/apt/sources.list.d/debian.sources \
    && apt-get update \
    && apt-get install -y --no-install-recommends openssl python3 unrar \
    && rm -rf /var/lib/apt/lists/*

# Workspace manifests
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json

# Install production dependencies
RUN npm ci --workspace backend --omit=dev \
    && npm cache clean --force

# Bookworm's rarfile lacks the link checks used by the extractor.
RUN --mount=from=ghcr.io/astral-sh/uv:latest,source=/uv,target=/bin/uv \
    --mount=type=bind,source=python/pyproject.toml,target=/tmp/pyproject.toml \
    --mount=type=bind,source=python/uv.lock,target=/tmp/uv.lock \
    uv export --quiet --project /tmp --frozen --no-dev --no-emit-project -o /tmp/constraints.txt \
    && uv pip install --no-cache --target ./scripts/archive -c /tmp/constraints.txt rarfile \
    && rm /tmp/constraints.txt
COPY scripts/archive/extract_archive.py ./scripts/archive/

# Backend build output
COPY --from=build /app/backend/dist ./backend/dist
COPY --from=build /app/backend/entrypoint.js ./backend/entrypoint.js

# Prisma configuration and migrations
COPY --from=build /app/backend/prisma.config.ts ./backend/prisma.config.ts
COPY --from=build /app/backend/prisma/ ./backend/prisma/

EXPOSE 3000

# Default: start Backend API
CMD ["node", "backend/entrypoint.js", "node", "backend/dist/index.js"]
