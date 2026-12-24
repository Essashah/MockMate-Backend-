# syntax=docker/dockerfile:1
FROM node:22-alpine AS base
WORKDIR /app

# Production dependencies only; kept separate so the runtime image carries no dev tooling.
FROM base AS prod-deps
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM base AS build
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json tsup.config.ts ./
COPY src ./src
RUN npm run build

FROM base AS runtime
ENV NODE_ENV=production
COPY package.json ./
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist

# Secrets are injected at runtime (-e / --env-file / host secret store), never baked in.
USER node
EXPOSE 4000

# Liveness only: any HTTP response means the process is serving. /v1/health also probes
# the database, and a Supabase blip should not make the orchestrator restart the API.
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/v1/health').then(()=>process.exit(0),()=>process.exit(1))"

# Direct exec (no npm wrapper) so SIGTERM reaches the process for graceful shutdown.
CMD ["node", "dist/index.js"]
