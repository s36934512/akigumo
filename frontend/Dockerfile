# Build stage
FROM node:22-bookworm-slim AS builder

WORKDIR /app

# Workspace manifests
COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/package.json

# Install workspace dependencies
RUN npm ci --workspace frontend

# Copy required workspace source
COPY frontend/ ./frontend/

# Build frontend
RUN npm run build --workspace frontend

# Production runtime stage
FROM caddy:2-alpine AS runtime

COPY --from=builder /app/frontend/dist/frontend/browser /usr/share/caddy

COPY Caddyfile /etc/caddy/Caddyfile

EXPOSE 80

CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
