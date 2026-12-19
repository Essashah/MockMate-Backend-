# MockMate: Sprint plan

Last updated 2026-12-19. Companion to [MVP_PLAN.md](./MVP_PLAN.md), which is the source of truth for scope.

Legend: `[x]` done, `[ ]` to do. Tick items off in the PR that completes them.

## Progress

| Sprint | Status |
| --- | --- |
| Sprint 0: Accounts and infrastructure | In progress |
| Sprint 1: Foundation | In progress |
| Sprint 2: RAG library | Not started |
| Sprint 3: AI drafting and review queue | Not started |
| Sprint 4: Practice and marking | Not started |
| Sprint 5: AI tutor | Not started |
| Sprint 6: Mocks and progress | Not started |
| Sprint 7: Polish and paid switch | Not started |
| Sprint 8: Pilot | Not started |

## How we work

- **Cadence:** 8 one-week sprints matching the MVP build plan, plus Sprint 0 for setup. Plan on Monday, demo and retro on Friday.
- **Definition of done (every task):** merged to `main`, typed (no `any`), lint passes, `next build` passes, row-level security covers any new table, works on a 360px-wide screen, and env vars are documented in `.env.example`.
- **Branching:** short-lived feature branches and small PRs. Squash-merge. Every PR gets a Vercel preview.
- **Migrations:** only through `supabase/migrations/` via the CLI. Never edit the schema in the dashboard. Regenerate types with `npm run db:types` after each migration.
- **Secrets:** only in `.env.local` and Vercel env. `SUPABASE_SECRET_KEY`, `ANTHROPIC_API_KEY`, and `VOYAGE_API_KEY` are used only in server code (route handlers, server actions, Inngest) guarded with `import "server-only"`, never in client components.
- **Supabase keys:** the new key format is used. `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` replaces the anon key and `SUPABASE_SECRET_KEY` replaces the service role key.
- **Timezone:** all daily limits use `Asia/Karachi`.

---

## Sprint 0: Accounts and infrastructure

Owner: you, before Week 1.

### Repo and tooling
- [x] Next.js 16 app skeleton with folder structure from the MVP plan
- [x] Dependencies installed: Supabase, Anthropic SDK, Inngest, Voyage, Zod
- [x] Dependencies installed: KaTeX, `server-only`, Vitest, Testing Library, jsdom, Playwright, `tsx`
- [x] `vitest.config.mts` with native tsconfig paths
- [x] npm scripts: `typecheck`, `test`, `test:watch`, `test:e2e`, `db:types`
- [x] `lint`, `typecheck`, `test`, and `build` all pass on the skeleton
- [x] MVP plan and sprint plan in `docs/`, linked from the README
- [x] `.env.example` documents all env vars
- [x] `.env.local` is gitignored

### Supabase
- [x] Supabase project created
- [x] `NEXT_PUBLIC_SUPABASE_URL` set in `.env.local`
- [x] `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` set in `.env.local`
- [x] `SUPABASE_SECRET_KEY` set in `.env.local`
- [x] Confirm project region is `ap-south-1` (Mumbai)
- [ ] Save the database password somewhere safe
- [x] Enable extensions `vector` (pgvector) and `pg_trgm` (done by the first migration)
- [x] Auth: enable email + password and magic link
- [x] Auth: site URL and redirect URL for localhost
- [ ] Auth: add Vercel preview and production redirect URLs
- [ ] Auth: turn email confirmation back on (off during development)
- [ ] Storage: create bucket `question-assets` (public read, admin and teacher write)
- [x] CLI: `npx supabase login`
- [x] CLI: `npx supabase link --project-ref jtywgwohyolzitlznczd`

### Other services
- [ ] `ANTHROPIC_API_KEY` set in `.env.local`
- [ ] `VOYAGE_API_KEY` set in `.env.local`
- [ ] Anthropic monthly spend limit set
- [ ] Voyage monthly spend limit set
- [ ] Vercel: import repo, set function region `bom1` (Mumbai), add env vars
- [ ] Inngest: create app, add event and signing keys to Vercel
- [ ] Inngest local dev works with `npx inngest-cli dev`
- [ ] Monitoring: Sentry (free) or Vercel logs at minimum

### Exit
- [ ] `npm run dev` connects to Supabase
- [ ] A Vercel preview deploys

---

## Sprint 1 (Week 1): Foundation

**Goal:** a user can sign up and log in with the right role, and the topic maps are in the database.

**Branch:** `sprint-1/foundation`, branched from `main` after the core migration was applied. Merge to `main` through a PR when the exit criteria pass.

**Build order** (one commit per step, so each is reviewable and revertable):
1. Env validation (`lib/env.ts`) and the three Supabase clients
2. `proxy.ts` session refresh and optimistic route guard
3. Data access layer (`lib/auth.ts`): current user, role checks
4. Auth server actions, `/auth/callback`, login and sign-up pages
5. App shell, sign out, subjects and topics pages
6. Seeds for Maths 4024 and Physics 5054
7. CI workflow
8. Role guards for `/review` and `/admin`, then manual end-to-end check

**Decisions for this sprint:**
- Route groups: `(marketing)` for the public landing page, `(auth)` for login and sign-up, `(app)` for signed-in pages.
- Next.js 16 has Cache Components on, so any component reading the session or cookies must sit inside `<Suspense>`.
- Server code verifies identity with `getClaims()`, never `getSession()`.
- `next` redirect targets are validated to same-origin paths only.

### Database: `20261219131500_core.sql`
- [x] Extensions `vector` and `pg_trgm` enabled in the migration
- [x] `profiles` table: `id` (FK `auth.users`), `full_name`, `role` (`student`/`teacher`/`admin`), `is_paid`, `school`, `created_at`, `updated_at`
- [x] `subjects` table: `id`, `code` (`4024`, `5054`), `name`
- [x] `topics` table: `id`, `subject_id`, `code`, `name`, `sort_order`
- [x] `syllabus_points` table: `id`, `topic_id`, `code`, `statement`, `sort_order`
- [x] Trigger: create a `profiles` row on `auth.users` insert, default role `student`
- [x] Helper functions `private.is_admin()`, `private.is_staff()` (teacher or admin), `private.is_paid()` (`security definer`, not exposed via the API)
- [x] RLS: subjects, topics and points readable by logged-in users, writable by admins only
- [x] RLS: users read and update their own profile; staff read all profiles
- [x] Users can update only `full_name` and `school` (column-level grant), so `role` and `is_paid` are protected
- [x] Migration applied with `npm run db:push` (`supabase db push --remote`)
- [x] Types generated with `npm run db:types`

### App
- [ ] `lib/supabase/` browser client
- [ ] `lib/supabase/` server client (async `cookies()`, `@supabase/ssr`)
- [ ] `lib/supabase/` admin client (secret key, guarded with `server-only`)
- [ ] `proxy.ts` (Next.js 16, replaces `middleware.ts`) refreshes the Supabase session
- [ ] Route guards: `/review` for teachers and admins, `/admin` for admins, the rest for logged-in users
- [ ] `(auth)` login page
- [ ] `(auth)` sign-up page
- [ ] Magic link callback at `/auth/callback`
- [ ] Sign out
- [ ] App shell: mobile-first nav and subject picker
- [ ] Subjects and topics list page

### CI
- [ ] GitHub Actions workflow: `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`

### Content
- [ ] Seed Maths 4024 topics and syllabus points in `supabase/seed/`
- [ ] Seed Physics 5054 topics and syllabus points in `supabase/seed/`
- [ ] Topic maps written in our own words from the syllabus structure
- [ ] Subject teacher verifies the topic maps

### Exit
- [ ] Sign up, log in, and see the subjects and topics list
- [ ] Admin role can be set by SQL

---

## Sprint 2 (Week 2): RAG library

**Goal:** search open-licensed sources by syllabus point.

### Database: `0002_rag.sql`
- [ ] Confirm Voyage model and dimension (`voyage-3.5`, 1024) before migrating
- [ ] `sources` table: `id`, `title`, `author`, `license`, `attribution`, `url`
- [ ] `source_chunks` table: `id`, `source_id`, `content`, `section`, `embedding vector(1024)`, `tokens`, `content_hash`
- [ ] HNSW index on `embedding` (`vector_cosine_ops`)
- [ ] RPC `match_chunks(query_embedding, match_count, subject_id)` returning similarity
- [ ] RLS: teachers and admins read, only the service role writes

### Code
- [ ] `lib/rag/chunk.ts`: split by headings, about 500 to 800 tokens, about 100 overlap, keep section titles
- [ ] `lib/rag/embed.ts`: Voyage batch embedding with `document` and `query` input types, exponential backoff
- [ ] `lib/rag/search.ts`: embed query and call `match_chunks`
- [ ] `scripts/load-source.ts` (run with `npx tsx`), idempotent via `content_hash`
- [ ] Inngest function `sources/ingest` for large books
- [ ] Unit tests for the chunker

### Content
- [ ] Load OpenStax College Physics
- [ ] Load OpenStax Prealgebra and Algebra
- [ ] Load other CC BY sources covering O Level scope
- [ ] Record full attribution for every source
- [ ] 10 to 20 deterministic templates per subject started

### Exit
- [ ] For 20 sample syllabus points, the top 5 chunks are relevant (checked by hand and recorded)

---

## Sprint 3 (Week 3): AI drafting and review queue

**Goal:** questions are generated as drafts and teachers are reviewing them.

### Database: `0003_questions.sql`
- [ ] `questions` table: `syllabus_point_id`, `type` (`mcq`/`numeric`/`short`), `stem`, `options`, `answer`, `marks`, `mark_scheme`, `worked_solution`, `difficulty` (1 to 5), `status` (`draft`/`approved`/`rejected`), `template_id`, `source_chunk_ids`, `created_by`, `reviewed_by`, `reviewed_at`, `review_note`
- [ ] `question_templates` table: `key`, `syllabus_point_id`, `stem_template`, `param_spec`
- [ ] `question_reports` table: `question_id`, `user_id`, `reason`, `created_at`
- [ ] Answer formats defined: mcq `{ correct }`, numeric `{ value, tolerance_abs | tolerance_rel, sig_figs?, unit? }`, short `{ accepted[] }`
- [ ] RLS: students see only `approved` questions
- [ ] Student-facing view or RPC omits `answer`, `mark_scheme`, `worked_solution`
- [ ] RLS: teachers and admins have full access
- [ ] Test that answers do not leak to students before submission

### Code
- [ ] `lib/ai/` Claude client
- [ ] `lib/ai/` prompts
- [ ] `lib/ai/` Zod schemas for structured output, with reject and retry on invalid output
- [ ] Drafting prompt uses syllabus point, retrieved chunks, Cambridge command words, M and A marks, target difficulty
- [ ] Template functions `generate(params) -> { values, answer }` written in TypeScript
- [ ] AI writes wording and solution placeholders only, never executed as code
- [ ] Inngest `questions/draft`: fan out per syllabus point, rate-limited, with retries
- [ ] `/review` queue with filters by subject, topic, status
- [ ] `/review` detail view: question, answer, mark scheme, solution, and sources (KaTeX rendered)
- [ ] `/review` actions: approve, edit then approve, reject with a note
- [ ] `/review` keyboard shortcuts

### Content
- [ ] 150 drafts per subject generated
- [ ] 50 approved per subject

### Exit
- [ ] 100 or more drafts per subject in the queue
- [ ] Teachers onboarded and approving

---

## Sprint 4 (Week 4): Practice and marking

**Goal:** students practise by topic and get marked instantly.

### Database: `0004_attempts.sql`
- [ ] `practice_sessions` table
- [ ] `attempts` table with `response`, `is_correct`, `marks_awarded`, `rendered_params`
- [ ] `topic_scores` table with rolling `strength`
- [ ] RLS: students read only their own attempts and scores
- [ ] Writes only via the server route, never from the browser client
- [ ] `daily_question_count(user_id)` using `Asia/Karachi` midnight

### Marking: `lib/marking/`
- [ ] `mcq` exact match
- [ ] `numeric` parsing (commas, scientific notation, units)
- [ ] `numeric` absolute and relative tolerance
- [ ] `numeric` optional significant figures check
- [ ] `short` normalisation (case, whitespace, Unicode) and accepted-list match
- [ ] Vitest unit tests including numeric edge cases

### API and pages
- [ ] `POST /api/mark`: load answer server-side, mark, write attempt, update `topic_scores`, return result
- [ ] Free limit of 10 questions a day enforced transactionally on the server
- [ ] Template parameters rendered and stored or signed server-side when served
- [ ] Question selection: approved, unseen first, weighted to student strength
- [ ] `/practice/[subject]` topic list
- [ ] Question card with KaTeX
- [ ] Feedback panel: score, mark scheme, worked solution, where marks were lost
- [ ] Next question flow
- [ ] "Report question" button

### Content
- [ ] 250 approved per subject

### Exit
- [ ] A free student is blocked cleanly at question 11 in a day
- [ ] All marking tests pass

---

## Sprint 5 (Week 5): AI tutor

**Goal:** paid students can ask why a step works.

### Database: `0005_tutor.sql`
- [ ] `tutor_threads` table
- [ ] `tutor_messages` table with `tokens_in` and `tokens_out`
- [ ] RLS: owner read and write only, `is_paid()` required to insert messages

### Code
- [ ] `POST /api/tutor` streaming Claude response
- [ ] Auth and `is_paid` verified server-side
- [ ] Context: question, approved mark scheme and solution, student's attempt, top RAG chunks
- [ ] System prompt: step by step, O Level scope, never contradicts the mark scheme, refuses off-topic
- [ ] Daily message cap per user
- [ ] Max output tokens per turn
- [ ] Sliding-window history truncation
- [ ] Token usage logging
- [ ] `/tutor` page
- [ ] "Ask the tutor" drawer on the feedback panel
- [ ] Upgrade prompt for free users

### Content
- [ ] 350 approved per subject

### Exit
- [ ] Tutor answers 20 test questions without contradicting the mark scheme

---

## Sprint 6 (Week 6): Mocks and progress

**Goal:** full timed papers, a predicted grade, and a weak-topic dashboard.

### Database: `0006_papers.sql`
- [ ] `paper_blueprints` table: `subject_id`, `name`, `duration_min`, `total_marks`, `spec`
- [ ] `papers` table: `blueprint_id`, `question_ids`, `status`
- [ ] `paper_attempts` table: `deadline_at`, `submitted_at`, `score`, `predicted_grade`
- [ ] `grade_boundaries` table: `blueprint_id`, `grade`, `min_percent`
- [ ] RLS for all new tables

### Code
- [ ] Paper builder matching blueprint weights, preferring unseen questions
- [ ] Paid students get papers weighted to weak topics
- [ ] Server-authoritative timer using `deadline_at`
- [ ] Client countdown with autosave
- [ ] Auto-submit at zero
- [ ] Server rejects late answers beyond a short grace window
- [ ] Free limit of 1 paper per calendar month enforced on the server
- [ ] Predicted grade through teacher-set `grade_boundaries`, labelled as an estimate
- [ ] `/papers/[subject]` list, sitting, and results pages
- [ ] `/progress` free view: basic per-topic scores
- [ ] `/progress` paid view: predicted grade trend, weak topics, practice plan

### Content
- [ ] 450 approved per subject
- [ ] Paper blueprints finalised
- [ ] Grade boundaries set by teachers

### Exit
- [ ] A student completes a timed paper on a phone and sees marks, grade, and weak topics

---

## Sprint 7 (Week 7): Polish and paid switch

### Admin and paywall
- [ ] `/admin` user search
- [ ] `/admin` `is_paid` toggle
- [ ] `/admin` role assignment
- [ ] `/admin` content pipeline stats
- [ ] `/admin` reported-question triage
- [ ] Free quota counters and paid states in `/practice`, `/papers`, `/progress`, `/tutor`
- [ ] Every gate enforced on the server

### Performance and quality
- [ ] Tested on a cheap Android phone over throttled 3G, LCP under 2.5s
- [ ] Server components by default, KaTeX loaded lazily where possible
- [ ] Compressed images from `question-assets`
- [ ] Accessibility: labels, keyboard navigation, focus states, contrast
- [ ] Error states: Claude failure, offline, expired session
- [ ] Offline autosave recovery during papers

### Security
- [ ] Audit every RLS policy
- [ ] Verify no answers in network payloads before submission
- [ ] Rate-limit `/api/*`
- [ ] Verify the secret key and AI keys only appear in server code
- [ ] Clean `npm audit` (currently 2 high)

### Feedback loop
- [ ] Nightly Inngest job recomputes `difficulty` from success rates
- [ ] Questions with 3 or more open reports return to `draft`

### Marketing
- [ ] Landing page ("Know your grade before the exam")
- [ ] Pricing page (free vs paid)
- [ ] OpenStax CC BY attribution page

### Testing
- [ ] Playwright: sign-up, practice, marking, 10/day cap
- [ ] Playwright: timed paper, autosave, submit, predicted grade
- [ ] Playwright: teacher review flow
- [ ] RLS tests for anon, free student, paid student, teacher, admin
- [ ] AI eval set of 25 syllabus points

### Content
- [ ] 500 approved per subject

### Exit
- [ ] No P0 or P1 bugs
- [ ] E2E suite green
- [ ] Full journey verified on mobile

---

## Sprint 8 (Week 8): Pilot

- [ ] Pilot class accounts created
- [ ] `is_paid` set for the pilot cohort if testing the full paid experience
- [ ] 30-minute onboarding with the partner school teacher
- [ ] Daily ops check: errors, Anthropic and Voyage spend, marking edge cases, reports
- [ ] In-app feedback prompt after each paper
- [ ] End-of-week student and teacher survey
- [ ] KPIs collected: weekly active students, questions per student, papers completed, report rate, tutor messages per paid student, topic score change
- [ ] Post-pilot review: PKR pricing, JazzCash and Easypaisa scope, post-MVP roadmap

### Exit
- [ ] Pilot metrics report
- [ ] Prioritised post-MVP backlog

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

- **Unit (Vitest):** marking functions, template generators, grade mapping, `Asia/Karachi` quota maths.
- **Database / RLS:** scripted tests with anon, student, teacher, and admin clients. Check row visibility, hidden answer columns, and blocked escalation of `role` and `is_paid`.
- **End to end (Playwright):** the flows listed in Sprint 7.
- **AI evals:** 25 fixed syllabus points checking schema pass rate, template accuracy, and tutor consistency with mark schemes.

## CI

- [ ] GitHub Actions: install, lint, typecheck, unit tests, build (Sprint 1)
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

## Decisions needed

- [ ] Teacher reviewer capacity (hours a week), needed by Week 2
- [ ] Pilot class size and start date, needed by Week 6
- [ ] Production domain, needed by Week 7
- [ ] Edexcel coverage, after the MVP
