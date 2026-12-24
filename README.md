# MockMate Backend

REST API for MockMate, an O Level exam practice platform: timed papers, instant marking, worked answers. Built with Node 22, TypeScript and Hono, on top of Supabase (Postgres, Auth, pgvector).

The web app lives in the separate `mockmate-frontend` repo. Planning docs: [MVP plan](docs/MVP_PLAN.md) and [Sprint plan](docs/SPRINT_PLAN.md).

## Setup

```bash
cp .env.example .env.local   # then fill in the values
npm install
npm run dev                  # http://localhost:4000
```

Requires Node 22.12 or newer.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server with reload, loads `.env.local` |
| `npm run build` | Bundle to `dist/` |
| `npm start` | Run the built server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no emit |
| `npm test` | Vitest |
| `npm run db:push` | Apply `supabase/migrations/` to the linked Supabase project |
| `npm run db:types` | Regenerate `src/lib/database.types.ts` from the live schema |

## Docker

```bash
docker build -t mockmate-api .
docker run --rm --env-file .env.local -p 4000:4000 mockmate-api
```

Config is read from the environment at runtime; the image contains no secrets (`.env*` is excluded by `.dockerignore`).

## Layout

```text
src/
  index.ts        server entry
  app.ts          Hono app
  config/         validated env
  middleware/     auth and role guards
  lib/            Supabase clients, generated DB types
  modules/        one folder per feature, mounted under /v1
  inngest/        background jobs
supabase/         migrations and seeds
scripts/          one-off tools
docs/             plans
```

## Security notes

- The secret key, Anthropic, Voyage and Inngest keys exist only here, never in the frontend.
- Every request is authenticated with the user's Supabase access token, verified against the project's JWKS. Queries run as that user, so row-level security stays in force.
- Schema changes go through migrations only. Never edit the schema in the dashboard.
