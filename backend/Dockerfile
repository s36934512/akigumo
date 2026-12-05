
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
COPY frontend/package.json ./frontend/package.json
COPY packages/contracts/package.json ./packages/contracts/package.json

RUN npm ci

# Required source
COPY backend/ ./backend/
COPY packages/contracts/ ./packages/contracts/

# Prisma generation
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build

RUN npm run build:contracts
RUN npm run prisma:generate --workspace backend
RUN npm run build --workspace backend


# Production runtime
FROM node:22-bookworm-slim AS runtime

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Install OpenSSL for Prisma
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

# Workspace manifests
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
COPY packages/contracts/package.json ./packages/contracts/package.json

# Install production dependencies
RUN npm ci --omit=dev \
    && npm cache clean --force

# Backend build output
COPY --from=build /app/backend/dist ./backend/dist
COPY --from=build /app/backend/entrypoint.js ./backend/entrypoint.js

# Contracts build output
COPY --from=build /app/packages/contracts/dist ./packages/contracts/dist

# Prisma configuration and migrations
COPY --from=build /app/backend/prisma.config.ts ./backend/prisma.config.ts
COPY --from=build /app/backend/prisma/ ./backend/prisma/

EXPOSE 3000

# Default: start Backend API
CMD ["node", "backend/entrypoint.js", "node", "backend/dist/index.js"]
