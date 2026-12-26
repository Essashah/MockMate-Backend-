# MockMate backend: Sprint plan

Last updated 2026-12-19. Scope comes from [MVP_PLAN.md](./MVP_PLAN.md). The frontend plan is in the `mockmate-frontend` repo (`docs/SPRINT_PLAN.md`). Both plans run on the same 8-week calendar and depend on each other through the API below.

Legend: `[x]` done, `[ ]` to do. Tick items off in the PR that completes them.

## Progress

| Sprint | Backend status |
| --- | --- |
| Sprint 0: Accounts and infrastructure | In progress (repos scaffolded, hosting and AI keys open) |
| Sprint 1: Foundation and API skeleton | Code complete; teacher check and real-token exit tests left |
| Sprint 2: RAG library | Not started |
| Sprint 3: AI drafting and review API | Not started |
| Sprint 4: Practice and marking | Not started |
| Sprint 5: AI tutor | Not started |
| Sprint 6: Papers and progress | Not started |
| Sprint 7: Admin, hardening, polish | Not started |
| Sprint 8: Pilot | Not started |

## Architecture

| | `mockmate` (backend, this repo) | `mockmate-frontend` |
| --- | --- | --- |
| Stack | Node 22, TypeScript, Hono, `@hono/zod-openapi`, Zod | Next.js 16, Tailwind 4 |
| Owns | REST API, marking, AI, RAG, background jobs, database migrations, seeds | Pages, UI, login screens, session cookie refresh |
| Secrets | Supabase secret key, Anthropic, Voyage, Inngest | None. Public values only |
| Local port | 4000 | 3000 |

- **Auth:** the browser signs in with Supabase Auth. The frontend sends the access token to the API as `Authorization: Bearer <token>`. The API verifies the signature against Supabase's JWKS (`jose`) on every request, then runs queries as that user, so row-level security still applies. The admin client (secret key) is used only for trusted work such as background jobs and admin tools.
- **Contract:** the API is versioned under `/v1`. It publishes an OpenAPI spec at `/openapi.json`, generated from the same Zod schemas that validate requests. The frontend generates typed calls from it. Breaking changes need a new version.
- **Errors:** every error returns `{ "error": { "code": string, "message": string } }` with a correct HTTP status. Every response carries a request id header for log tracing.
- **Layering:** `src/modules/<name>/` holds routes, schemas and services for one feature. Routes stay thin: parse, authorise, call a service, return. Business logic (marking, AI, RAG) is plain TypeScript with no Hono imports, so it is unit-testable.

```text
mockmate/
├── src/
│   ├── index.ts          Node server entry
│   ├── app.ts            Hono app: CORS, request id, error handler, /openapi.json
│   ├── config/           env validation
│   ├── lib/              Supabase clients, generated database types
│   ├── middleware/       auth, roles, paid gate, rate limits
│   ├── modules/          health, profile, syllabus, questions, practice, tutor, papers, admin
│   └── inngest/          background jobs
├── supabase/             migrations, seeds
├── scripts/              one-off tools (load source books)
└── docs/
```

## Planned API surface

| Sprint | Endpoint | Who |
| --- | --- | --- |
| 1 | `GET /v1/health` | public |
| 1 | `GET /v1/me`, `PATCH /v1/me` | signed in |
| 1 | `GET /v1/subjects`, `GET /v1/subjects/:code/topics` | signed in |
| 2 | `GET /v1/sources/search?q=` | staff |
| 3 | `GET /v1/review/questions`, `GET /v1/review/questions/:id`, `PATCH /v1/review/questions/:id`, `POST /v1/review/questions/:id/approve`, `POST /v1/review/questions/:id/reject` | staff |
| 3 | `POST /v1/questions/:id/report` | signed in |
| 4 | `GET /v1/practice/next?topic=` | signed in |
| 4 | `POST /v1/practice/answer` | signed in |
| 4 | `GET /v1/practice/quota` | signed in |
| 5 | `POST /v1/tutor` (server-sent events stream) | paid |
| 6 | `GET /v1/papers/blueprints`, `POST /v1/papers/start`, `PUT /v1/papers/attempts/:id/answers`, `POST /v1/papers/attempts/:id/submit`, `GET /v1/papers/attempts/:id` | signed in |
| 6 | `GET /v1/progress`, `GET /v1/progress/plan` | signed in, plan is paid |
| 7 | `GET /v1/admin/users`, `PATCH /v1/admin/users/:id`, `GET /v1/admin/reports`, `GET /v1/admin/stats` | admin |
| 3+ | `/api/inngest` (Inngest webhook) | Inngest |

## How we work

- **Cadence:** 8 one-week sprints, plus Sprint 0. Plan on Monday, demo and retro on Friday.
- **Definition of done (every task):** merged to `main` through a PR, typed (no `any`), `npm run lint`, `typecheck`, `test` and `build` pass, new tables have row-level security, new endpoints appear in the OpenAPI spec with request and response schemas, and new env vars are in `.env.example`.
- **Branching:** one branch per sprint (`sprint-N/<name>`), small commits, squash-merge to `main`.
- **Migrations:** only through `supabase/migrations/` via the CLI. Never edit the schema in the dashboard. Run `npm run db:push`, then `npm run db:types`, and copy `src/lib/database.types.ts` into the frontend when the schema changes.
- **Secrets:** only in `.env.local` and the host's env settings. Never returned from the API or logged.
- **Supabase keys:** new format. The publishable key replaces the anon key and the secret key replaces the service role key.
- **Timezone:** all daily and monthly limits use `Asia/Karachi`.

---

## Sprint 0: Accounts and infrastructure

Owner: you, before Week 1.

### Repo and tooling
- [x] Node 22 + TypeScript project with Hono, `@hono/zod-openapi`, `@hono/node-server`, `jose`, Zod
- [x] Supabase JS, Anthropic SDK, Voyage and Inngest dependencies installed
- [x] `tsx` (dev), `tsup` (build), Vitest, ESLint with typescript-eslint
- [x] npm scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `db:push`, `db:types`
- [x] Folder layout in place
- [x] `lint`, `typecheck`, `test` and `build` pass on the baseline
- [x] `.env.example` documents all env vars, `.env.local` is gitignored
- [x] Planning docs in `docs/`
- [x] Baseline committed on `backend/baseline`
- [ ] Baseline merged to `main` through a PR

### Supabase
- [x] Project created in Mumbai (`ap-south-1`)
- [x] URL, publishable key and secret key set in `.env.local`
- [x] CLI logged in and linked to the project
- [x] Extensions `vector` and `pg_trgm` enabled (first migration)
- [x] Auth: email + password and magic link enabled, localhost site URL and redirect URL set
- [ ] Save the database password somewhere safe
- [ ] Auth: add production redirect URLs
- [ ] Auth: turn email confirmation back on (off during development)
- [ ] Storage: bucket `question-assets` (public read, admin and teacher write)
- [ ] Custom SMTP for auth emails (the built-in sender is rate-limited)

### Other services
- [ ] `ANTHROPIC_API_KEY` set, monthly spend limit set
- [ ] `VOYAGE_API_KEY` set, monthly spend limit set
- [ ] Inngest app created, event and signing keys added
- [ ] `npx inngest-cli dev` works locally
- [ ] Backend host chosen (Vercel functions in `bom1`, or a Node host in Mumbai such as Fly.io or Render) and a first deploy done
- [ ] Error monitoring (Sentry free plan, or the host's logs at minimum)

### Exit
- [ ] `npm run dev` serves `GET /v1/health` and connects to Supabase

---

## Sprint 1 (Week 1): Foundation and API skeleton

**Goal:** a signed-in user can call the API and get their profile and the subject and topic lists. The topic maps are in the database.

**Branch:** `sprint-1/api`.

**Build order** (one commit per step):
- [x] 1. `src/config/env.ts`: Zod-validated server env
- [x] 2. `src/lib/supabase.ts`: admin client and per-request user client
- [x] 3. `src/app.ts` and `src/index.ts`: Hono app, request id, CORS, error handler, `GET /v1/health`
- [x] 4. `src/middleware/auth.ts`: Bearer token verification with JWKS, user context, role guards
- [x] 5. `GET /v1/me` and `PATCH /v1/me`
- [x] 6. `GET /v1/subjects` and `GET /v1/subjects/:code/topics`, plus `/openapi.json`
- [x] 7. Seeds for Maths 4024 and Physics 5054
- [x] 8. CI workflow

### Database: `20261219131500_core.sql`
- [x] Extensions `vector` and `pg_trgm`
- [x] `profiles`: `id` (FK `auth.users`), `full_name`, `role` (`student`/`teacher`/`admin`), `is_paid`, `school`, `created_at`, `updated_at`
- [x] `subjects`: `id`, `code` (`4024`, `5054`), `name`
- [x] `topics`: `id`, `subject_id`, `code`, `name`, `sort_order`
- [x] `syllabus_points`: `id`, `topic_id`, `code`, `statement`, `sort_order`
- [x] Trigger: create a `profiles` row on `auth.users` insert, default role `student`
- [x] Helper functions `private.is_admin()`, `private.is_staff()`, `private.is_paid()` (`security definer`, not exposed through the API)
- [x] RLS: subjects, topics and points readable by signed-in users, writable by admins only
- [x] RLS: users read and update their own profile, staff read all profiles
- [x] Column-level grant: users can update only `full_name` and `school`, so `role` and `is_paid` are protected
- [x] Migration applied with `npm run db:push`, types generated with `npm run db:types`

### API
- [x] Env validation fails fast with a clear message on missing or bad values
- [x] Admin client (secret key) and user client (publishable key + the caller's token)
- [x] Hono app with request id, CORS from `CORS_ORIGINS`, JSON error handler, 404 handler
- [x] `GET /v1/health` (checks the database connection)
- [x] Auth middleware: verifies the Bearer token against Supabase JWKS, rejects missing, expired or forged tokens with 401
- [x] Role guards: `requireRole("teacher" | "admin")`, with 403 on failure
- [x] `GET /v1/me` returns id, email, name, role, `isPaid`
- [x] `PATCH /v1/me` updates `full_name` and `school` only
- [x] `GET /v1/subjects` and `GET /v1/subjects/:code/topics` (topics with syllabus points)
- [x] `/openapi.json` generated from the Zod route schemas (OpenAPI 3.1, Bearer scheme)
- [x] Unit tests for the env parser and auth middleware (valid, expired, forged, missing token)
- [x] Route tests for health, profile, subjects and topics (37 tests in total)

### Content
- [x] Seed Maths 4024 topics and syllabus points in `supabase/seed/syllabus.sql` (14 topics, 54 points)
- [x] Seed Physics 5054 topics and syllabus points in `supabase/seed/syllabus.sql` (21 topics, 76 points)
- [x] Topic maps written in our own words from the syllabus structure (draft)
- [x] Seed is idempotent: re-running updates rows and keeps ids (checked on an in-memory Postgres)
- [x] Seed applied to Supabase with `npm run db:seed` (2 subjects, 35 topics, 130 points confirmed live)
- [ ] Subject teacher verifies the topic maps

### CI
- [x] GitHub Actions: `npm ci`, lint, typecheck, test, build (`.github/workflows/ci.yml`)
- [ ] CI is green on the sprint PR

### Exit
- [ ] With a real Supabase token, `GET /v1/me` and `GET /v1/subjects` return correct data
- [x] Without a token both return 401
- [ ] Admin role can be set by SQL and `requireRole` respects it

---

## Sprint 2 (Week 2): RAG library

**Goal:** search open-licensed sources by syllabus point.

**Branch:** `sprint-2/rag`.

### Database: `0002_rag.sql`
- [ ] Confirm Voyage model and dimension (`voyage-3.5`, 1024) before migrating
- [ ] `sources`: `id`, `title`, `author`, `license`, `attribution`, `url`
- [ ] `source_chunks`: `id`, `source_id`, `content`, `section`, `embedding vector(1024)`, `tokens`, `content_hash`
- [ ] HNSW index on `embedding` (`vector_cosine_ops`)
- [ ] RPC `match_chunks(query_embedding, match_count, subject_id)` returning similarity
- [ ] RLS: staff read, only the service role writes

### Code
- [ ] `src/modules/rag/chunk.ts`: split by headings, about 500 to 800 tokens with about 100 overlap, keep section titles
- [ ] `src/modules/rag/embed.ts`: Voyage batch embedding, `document` and `query` input types, exponential backoff
- [ ] `src/modules/rag/search.ts`: embed the query and call `match_chunks`
- [ ] `scripts/load-source.ts`: ingest OpenStax PDFs or HTML, idempotent via `content_hash`
- [ ] Inngest function `sources/ingest` for large books
- [ ] `GET /v1/sources/search?q=` (staff)
- [ ] Unit tests for the chunker

### Content
- [ ] Load OpenStax College Physics
- [ ] Load OpenStax Prealgebra and Algebra
- [ ] Load other CC BY sources covering O Level scope
- [ ] Record full attribution for every source
- [ ] Start 10 to 20 deterministic question templates per subject

### Exit
- [ ] For 20 sample syllabus points, the top 5 chunks are relevant (checked by hand and recorded)

---

## Sprint 3 (Week 3): AI drafting and review API

**Goal:** questions are generated as drafts and teachers are reviewing them.

**Branch:** `sprint-3/questions`.

### Database: `0003_questions.sql`
- [ ] `questions`: `syllabus_point_id`, `type` (`mcq`/`numeric`/`short`), `stem`, `options`, `answer`, `marks`, `mark_scheme`, `worked_solution`, `difficulty` (1 to 5), `status` (`draft`/`approved`/`rejected`), `template_id`, `source_chunk_ids`, `created_by`, `reviewed_by`, `reviewed_at`, `review_note`
- [ ] `question_templates`: `key`, `syllabus_point_id`, `stem_template`, `param_spec`
- [ ] `question_reports`: `question_id`, `user_id`, `reason`, `created_at`
- [ ] Answer formats: mcq `{ correct }`, numeric `{ value, tolerance_abs | tolerance_rel, sig_figs?, unit? }`, short `{ accepted[] }`
- [ ] RLS: students see only `approved` questions, never `answer`, `mark_scheme` or `worked_solution` before they submit (served through a view or RPC that omits those columns)
- [ ] RLS: staff have full access
- [ ] Test that answers do not leak to students

### Code
- [ ] `src/modules/ai/`: Claude client, prompts, Zod schemas for structured output; invalid drafts are rejected and retried
- [ ] Drafting prompt uses the syllabus point, retrieved chunks, Cambridge command words, M and A mark conventions, target difficulty
- [ ] Template functions `generate(params) -> { values, answer }` in TypeScript. The AI writes wording and solution text only. AI output is never executed as code
- [ ] Inngest `questions/draft`: fan out per syllabus point, rate-limited, with retries
- [ ] Review endpoints: list with filters (subject, topic, status), detail, edit, approve, reject with note
- [ ] `POST /v1/questions/:id/report`

### Content
- [ ] 150 drafts per subject generated, 50 approved

### Exit
- [ ] 100 or more drafts per subject in the queue
- [ ] Teachers onboarded and approving through the frontend

---

## Sprint 4 (Week 4): Practice and marking

**Goal:** students practise by topic and get marked instantly.

**Branch:** `sprint-4/practice`.

### Database: `0004_attempts.sql`
- [ ] `practice_sessions`
- [ ] `attempts`: `response`, `is_correct`, `marks_awarded`, `rendered_params`
- [ ] `topic_scores`: rolling `strength`
- [ ] RLS: students read only their own attempts and scores, writes only through the API
- [ ] `daily_question_count(user_id)` using `Asia/Karachi` midnight

### Code
- [ ] `src/modules/marking/` pure functions with Vitest tests
  - [ ] `mcq`: exact option match
  - [ ] `numeric`: parse commas, scientific notation and units; absolute and relative tolerance; optional significant-figure check
  - [ ] `short`: normalise case, whitespace and Unicode, match against the accepted list
- [ ] `GET /v1/practice/next?topic=`: approved, unseen first, weighted to the student's strength; answer fields omitted
- [ ] Template parameters rendered and signed or stored when served, so marking uses the same values
- [ ] `POST /v1/practice/answer`: marks, writes the attempt, updates `topic_scores`, returns score, mark scheme and worked solution
- [ ] Free limit of 10 questions a day enforced transactionally on the server (429 with a clear error code)
- [ ] `GET /v1/practice/quota`

### Content
- [ ] 250 approved per subject

### Exit
- [ ] A free student is blocked cleanly at question 11 in a day
- [ ] All marking tests pass, including numeric edge cases

---

## Sprint 5 (Week 5): AI tutor

**Goal:** paid students can ask why a step works.

**Branch:** `sprint-5/tutor`.

### Database: `0005_tutor.sql`
- [ ] `tutor_threads` and `tutor_messages` (with `tokens_in` and `tokens_out`)
- [ ] RLS: owner read and write only, `is_paid()` required to insert messages

### Code
- [ ] `POST /v1/tutor` streams Claude's reply as server-sent events
- [ ] Paid check on the server (402 or 403 with an error code the frontend can show an upgrade prompt for)
- [ ] Context: question, approved mark scheme and solution, the student's attempt, top RAG chunks
- [ ] System prompt: step by step, O Level scope, never contradicts the mark scheme, refuses off-topic requests
- [ ] Daily message cap per user, max output tokens per reply, sliding-window history, token usage logging

### Content
- [ ] 350 approved per subject

### Exit
- [ ] The tutor answers 20 test questions without contradicting the mark scheme

---

## Sprint 6 (Week 6): Papers and progress

**Goal:** full timed papers, a predicted grade, and weak-topic data.

**Branch:** `sprint-6/papers`.

### Database: `0006_papers.sql`
- [ ] `paper_blueprints`: `subject_id`, `name`, `duration_min`, `total_marks`, `spec`
- [ ] `papers`: `blueprint_id`, `question_ids`, `status`
- [ ] `paper_attempts`: `started_at`, `deadline_at`, `submitted_at`, `score`, `predicted_grade`
- [ ] `grade_boundaries`: `blueprint_id`, `grade`, `min_percent`
- [ ] RLS on all new tables

### Code
- [ ] Paper builder: matches blueprint weights, prefers unseen questions, paid students get papers weighted to weak topics
- [ ] `POST /v1/papers/start` stores `deadline_at` on the server
- [ ] Answers autosaved with `PUT /v1/papers/attempts/:id/answers`, late answers rejected after a short grace window
- [ ] `POST /v1/papers/attempts/:id/submit` marks the paper and returns results
- [ ] Free limit of 1 paper per calendar month (`Asia/Karachi`)
- [ ] Predicted grade through teacher-set boundaries, returned with an `estimate: true` flag
- [ ] `GET /v1/progress` (per-topic scores) and `GET /v1/progress/plan` (paid: weak topics and practice plan)

### Content
- [ ] 450 approved per subject, paper blueprints and grade boundaries set

### Exit
- [ ] A timed paper completes end to end through the API: start, autosave, submit, grade

---

## Sprint 7 (Week 7): Admin, hardening, polish

**Branch:** `sprint-7/hardening`.

- [ ] Admin endpoints: user search, `is_paid` toggle, role change, content stats, reported-question triage
- [ ] Staff membership stays `profiles.role` (`teacher` or `admin`). An admin adds or removes staff through the role-change endpoint. Students cannot promote themselves. Staff-only routes keep returning 403 for students.
- [ ] Rate limits on `/v1/*` (stricter on `/v1/tutor` and `/v1/practice/answer`)
- [ ] Security pass: audit every RLS policy, verify no answers leak before submission, verify the secret key is never logged or returned, check CORS is limited to the real frontend origins
- [ ] `npm audit` clean
- [ ] Nightly Inngest job recomputes `difficulty` from success rates and sends questions with 3 or more open reports back to `draft`
- [ ] Graceful handling of Claude timeouts and rate limits (retry, clear error codes)
- [ ] Structured logging with request ids, error alerts set up
- [ ] Load test of marking and quota endpoints
- [ ] RLS tests for anon, free student, paid student, teacher and admin
- [ ] AI eval set of 25 syllabus points (schema pass rate, template accuracy, tutor consistency)
- [ ] 500 approved per subject

### Exit
- [ ] No P0 or P1 bugs, security checklist complete

---

## Sprint 8 (Week 8): Pilot

- [ ] Pilot accounts provisioned, `is_paid` set for the pilot cohort if testing the full paid experience
- [ ] Daily ops check: errors, Anthropic and Voyage spend, marking edge cases, reports
- [ ] KPIs collected from the database: weekly active students, questions per student, papers completed, report rate, tutor messages per paid student, topic score change
- [ ] Post-pilot review: PKR pricing, JazzCash and Easypaisa scope, post-MVP roadmap

### Exit
- [ ] Pilot metrics report and a prioritised post-MVP backlog

---

## Content track (runs in parallel)

Targets are per subject. Tick when reached.

- [ ] Week 1: topic map complete and verified by a teacher
- [ ] Week 2: sources ingested, 10 to 20 templates per subject
- [ ] Week 3: 150 drafts, 50 approved
- [ ] Week 4: 250 approved
- [ ] Week 5: 350 approved
- [ ] Week 6: 450 approved, blueprints and boundaries set
- [ ] Week 7: 500 approved (1,000 total across both subjects)

Track weekly: approval rate, median review time per question, and top rejection reasons (feed them back into the drafting prompts).

## Testing strategy

- **Unit (Vitest):** marking, templates, grade mapping, quota maths, auth middleware, chunker.
- **API:** route tests with Hono's `app.request()` against a test Supabase project or mocked clients.
- **Database / RLS:** scripted tests with anon, student, teacher and admin tokens. Check row visibility, hidden answer columns, and blocked escalation of `role` and `is_paid`.
- **AI evals:** 25 fixed syllabus points checking schema pass rate, template accuracy and tutor consistency with mark schemes.

## CI

- [x] GitHub Actions: install, lint, typecheck, unit tests, build (Sprint 1)
- [ ] Migrations applied to a throwaway database in CI
- [ ] RLS tests in CI

## Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Teacher review bottleneck | Lock reviewer hours by Week 2; use templates so one approval gives many variants |
| Incorrect AI answers | Code computes template answers; teachers approve everything; students can report questions |
| Answer leakage to client | Serve student questions only through a view or RPC that strips answer fields; test it |
| Unbounded AI cost | Provider spend limits, per-user tutor caps, token logging |
| Predicted grade trust | Label it an estimate; teachers set the boundaries |
| Copyright | Never ingest Cambridge papers or mark schemes; record licence and attribution per source |
| API and UI drift | OpenAPI spec generated from the code; the frontend regenerates its client from it |
| Token misuse across origins | Short-lived Supabase tokens, signature check on every request, CORS limited to known origins |

## Decisions needed

- [ ] Backend host (Vercel functions vs a Node host in Mumbai), needed by Week 1
- [ ] Teacher reviewer capacity (hours a week), needed by Week 2
- [ ] Pilot class size and start date, needed by Week 6
- [ ] Production domain, needed by Week 7
- [ ] Edexcel coverage, after the MVP
