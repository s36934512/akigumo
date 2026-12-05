# Build stage
FROM node:22-bookworm-slim AS builder

WORKDIR /app

# Workspace root
COPY package.json package-lock.json ./

# Workspace package manifests
COPY frontend/package.json ./frontend/package.json
COPY backend/package.json ./backend/package.json
COPY packages/contracts/package.json ./packages/contracts/package.json

# Install workspace dependencies
RUN npm ci

# Copy required workspace source
COPY frontend/ ./frontend/
COPY packages/contracts/ ./packages/contracts/

# Build shared contracts first, then frontend
RUN npm run build:contracts
RUN npm run build --workspace frontend

# Production runtime stage
FROM caddy:2-alpine AS runtime

COPY --from=builder /app/frontend/dist/frontend/browser /usr/share/caddy

COPY Caddyfile /etc/caddy/Caddyfile

EXPOSE 80

CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
