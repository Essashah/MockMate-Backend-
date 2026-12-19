# MockMate: Sprint plan

Last updated 2026-12-19. Companion to [MVP_PLAN.md](./MVP_PLAN.md), which is the source of truth for scope.

## How we work

- **Cadence:** 8 one-week sprints matching the MVP build plan, plus Sprint 0 for setup. Plan on Monday, demo and retro on Friday.
- **Definition of done (every task):** merged to `main`, typed (no `any`), lint passes, `next build` passes, row-level security covers any new table, works on a 360px-wide screen, and env vars are documented in `.env.example`.
- **Branching:** short-lived feature branches and small PRs. Squash-merge. Every PR gets a Vercel preview.
- **Migrations:** only through `supabase/migrations/` via the CLI. Never edit the schema in the dashboard. Regenerate types (`npx supabase gen types typescript --linked > lib/supabase/database.types.ts`) after each migration.
- **Secrets:** only in `.env.local` and Vercel env. `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, and `VOYAGE_API_KEY` are used only in server code (route handlers, server actions, Inngest) guarded with `import "server-only"`, never in client components.
- **Timezone:** all daily limits use `Asia/Karachi`.

## Sprint 0: Accounts and infrastructure (owner: you, before Week 1)

| Task | Detail |
| --- | --- |
| Supabase project | Region `ap-south-1` (Mumbai). Save the DB password. |
| Extensions | Enable `vector` (pgvector) and `pg_trgm`. |
| Auth | Email + password and magic link. Set site URL and redirect URLs (localhost and Vercel preview/prod). Turn on email confirmation. |
| Storage | Bucket `question-assets` (public read, admin and teacher write). |
| CLI | `npx supabase login`, then `npx supabase link --project-ref <ref>`. |
| Keys | Fill `.env.local` from `.env.example`: Supabase URL, anon key, service role key, Anthropic, Voyage. |
| Vercel | Import repo, function region `bom1` (Mumbai), add env vars. |
| Inngest | Create app, add event and signing keys to Vercel. Local dev uses `npx inngest-cli dev`. |
| Monitoring | Sentry (free) or Vercel logs as a minimum. |
| Budget caps | Set Anthropic and Voyage monthly spend limits. |

**Exit:** `npm run dev` connects to Supabase, and a Vercel preview deploys.

## Sprint 1 (Week 1): Foundation

**Goal:** a user can sign up and log in with the right role, and the topic maps are in the database.

### Database (migration `0001_core.sql`)

| Table | Key columns |
| --- | --- |
| `profiles` | `id` (FK `auth.users`), `full_name`, `role` (`student`/`teacher`/`admin`), `is_paid` bool, `school`, `created_at` |
| `subjects` | `id`, `code` (`4024`, `5054`), `name` |
| `topics` | `id`, `subject_id`, `code`, `name`, `order` |
| `syllabus_points` | `id`, `topic_id`, `code`, `statement`, `order` |

- Trigger: create a `profiles` row on `auth.users` insert, with default role `student`.
- Helper SQL functions: `is_admin()`, `is_teacher()`, `is_paid()` (`security definer`, read from `profiles`). All row-level security policies use these.
- Row-level security: subjects, topics and points are readable by anyone logged in and writable by admins only. A user can read and update their own profile, but not `role` or `is_paid` (enforced with a column-level grant or `before update` trigger).

### App

- `lib/supabase/`: browser client, server client (async `cookies()`, `@supabase/ssr`), and an admin client (service role, guarded with `server-only`).
- `proxy.ts` (Next.js 16 convention, replacing `middleware.ts`) that refreshes the Supabase session and guards routes: `/review` for teachers and admins, `/admin` for admins, everything else under the app for logged-in users.
- `(auth)`: login, sign-up, magic link callback (`/auth/callback`), sign out.
- App shell: mobile-first nav, subject picker.
- CI: GitHub Actions workflow running `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm test`, and `npm run build`.

### Content

- Seed `supabase/seed/`: Maths 4024 and Physics 5054 topics and syllabus points, written in our own words from the syllabus structure.

**Exit:** sign up, log in, and see the subjects and topics list. The admin role is set by SQL.

## Sprint 2 (Week 2): RAG library

**Goal:** search open-licensed sources by syllabus point.

### Database (`0002_rag.sql`)

| Table | Key columns |
| --- | --- |
| `sources` | `id`, `title`, `author`, `license`, `attribution`, `url` |
| `source_chunks` | `id`, `source_id`, `content`, `section`, `embedding vector(1024)`, `tokens`, `content_hash` |

- Confirm Voyage embedding model (`voyage-3.5`, 1024 dimensions) before running migration.
- HNSW index on `embedding` (`vector_cosine_ops`).
- RPC `match_chunks(query_embedding, match_count, subject_id)` returns chunks with cosine similarity.
- Row-level security: teachers and admins read; only the service role writes.

### Code

- `lib/rag/chunk.ts`: split by headings, ~500–800 tokens with ~100-token overlap, preserving section titles.
- `lib/rag/embed.ts`: Voyage batch embedding (`input_type: "document"` for chunks, `"query"` for searches) with exponential backoff retries.
- `lib/rag/search.ts`: embed the query and call `match_chunks`.
- `scripts/load-source.ts` (run via `npx tsx`): ingest OpenStax PDFs/HTML into chunks and embeddings, idempotent via `content_hash`.
- Inngest function `sources/ingest` for large books.

### Content

- Load OpenStax College Physics, Prealgebra/Algebra, and other CC BY sources covering O Level scope. Record full attribution for each.

**Exit:** for 20 sample syllabus points, the top 5 chunks are relevant (verified manually and recorded).

## Sprint 3 (Week 3): AI drafting and review queue

**Goal:** questions are generated as drafts and teachers are reviewing them.

### Database (`0003_questions.sql`)

| Table | Key columns |
| --- | --- |
| `questions` | `id`, `syllabus_point_id`, `type` (`mcq`/`numeric`/`short`), `stem`, `options` jsonb, `answer` jsonb, `marks`, `mark_scheme` jsonb, `worked_solution`, `difficulty` (1–5), `status` (`draft`/`approved`/`rejected`), `template_id` null, `source_chunk_ids` uuid[], `created_by`, `reviewed_by`, `reviewed_at`, `review_note` |
| `question_templates` | `id`, `key` (maps to a TS function), `syllabus_point_id`, `stem_template`, `param_spec` jsonb |
| `question_reports` | `id`, `question_id`, `user_id`, `reason`, `created_at` |

- `answer` format by type:
  - `mcq`: `{ correct: "B" }`
  - `numeric`: `{ value, tolerance_abs | tolerance_rel, sig_figs?, unit? }`
  - `short`: `{ accepted: ["..."] }`
- Row-level security: students can see only `approved` questions, and never `answer`, `mark_scheme`, or `worked_solution` before they submit. Serve student questions exclusively through a view or RPC that omits answer fields. Teachers and admins have full access.

### Code

- `lib/ai/`: Claude client, prompts, and Zod schemas for structured output validation; invalid drafts are rejected and retried.
- Drafting prompt: syllabus point, retrieved chunks, Cambridge command words, M/A mark conventions, target difficulty. Outputs stem, options, answer, mark scheme, and worked solution.
- **Templates:** engineers write deterministic TypeScript functions `generate(params) → { values, answer }` in `lib/marking/templates/` (or `lib/questions/templates/`). AI writes only the wording and solution text with placeholders. AI output is never evaluated as code.
- Inngest `questions/draft`: fan out per syllabus point, rate-limited with retries.
- `/review`: queue filtered by subject, topic, and status; side-by-side view of question (rendered with KaTeX), answer, mark scheme, solution, and source chunks; approve, edit-then-approve, or reject with note; keyboard shortcuts.

**Exit:** 100+ drafts per subject in the queue, and teachers onboarded and approving.

## Sprint 4 (Week 4): Practice and marking

**Goal:** students practise by topic and get marked instantly.

### Database (`0004_attempts.sql`)

| Table | Key columns |
| --- | --- |
| `practice_sessions` | `id`, `user_id`, `topic_id`, `started_at`, `completed_at` |
| `attempts` | `id`, `user_id`, `question_id`, `session_id` / `paper_attempt_id`, `response` jsonb, `is_correct`, `marks_awarded`, `rendered_params` jsonb, `created_at` |
| `topic_scores` | `user_id`, `topic_id`, `attempts`, `correct`, `strength` (rolling), `updated_at` |

- Row-level security: a student can read only their own attempts and scores. Writes happen strictly via the server route handler, never directly from the browser client.
- SQL function `daily_question_count(user_id)` computed against `Asia/Karachi` midnight.

### Code

- `lib/marking/`: pure functions covered by Vitest unit tests.
  - `mcq`: exact option match.
  - `numeric`: parse input (commas, scientific notation, optional units), compare within absolute/relative tolerance, optional significant-figures check.
  - `short`: normalise (case, whitespace, Unicode) and match against accepted list.
- `POST /api/mark`: load answer server-side, mark, insert `attempts` row, update `topic_scores`, and return score, mark scheme, and worked solution. Enforce the 10-questions/day free limit transactionally on the server.
- Template questions: render and persist/sign parameters on the server when served so marking evaluates against the exact values shown.
- `/practice/[subject]`: topic list, question card (KaTeX math rendering), submit, instant feedback (score, mark scheme, worked solution, where marks were lost), next question, and "Report question".
- Question selection: approved questions in topic, unseen first, weighted to student strength.

**Exit:** free student is blocked cleanly at question 11/day. All marking unit tests pass, including numeric edge cases.

## Sprint 5 (Week 5): AI tutor

**Goal:** paid students can ask why a step works.

### Database (`0005_tutor.sql`)

- `tutor_threads` (`id`, `user_id`, `question_id`, `created_at`) and `tutor_messages` (`id`, `thread_id`, `role`, `content`, `tokens_in`, `tokens_out`, `created_at`).
- Row-level security: owner read/write only; `is_paid()` required for message inserts.

### Code

- `POST /api/tutor`: streaming Claude response. Verify auth and `is_paid` server-side. Ground context in the question stem, approved mark scheme and worked solution, student's submitted attempt, and top RAG chunks.
- System prompt: explain step by step within O Level syllabus scope, never contradict the approved mark scheme, refuse off-topic prompts.
- Cost controls: daily message cap per user, max output tokens per turn, sliding window history truncation, and token usage logging.
- `/tutor` view plus contextual "Ask the tutor" drawer on question feedback.

**Exit:** tutor answers 20 test questions accurately without contradicting the mark scheme. Free users see a clear upgrade prompt.

## Sprint 6 (Week 6): Mocks and progress

**Goal:** full timed papers, a predicted grade, and a weak-topic dashboard.

### Database (`0006_papers.sql`)

| Table | Key columns |
| --- | --- |
| `paper_blueprints` | `id`, `subject_id`, `name` (e.g. `4024 Paper 1`), `duration_min`, `total_marks`, `spec` jsonb (topic weights and mark distribution) |
| `papers` | `id`, `blueprint_id`, `question_ids` uuid[], `status` |
| `paper_attempts` | `id`, `user_id`, `paper_id`, `started_at`, `deadline_at`, `submitted_at`, `score`, `predicted_grade` |
| `grade_boundaries` | `blueprint_id`, `grade`, `min_percent` |

### Code

- Paper builder: assemble approved questions matching blueprint weights while preferring unseen questions. Paid students get papers weighted toward weak topics.
- Exam timer: `deadline_at` is authoritative on the server. Client shows countdown, autosaves responses locally and to the server, auto-submits at zero, and server rejects late submissions past a small network grace window.
- Free limit: 1 full paper per calendar month (`Asia/Karachi`), enforced transactionally on the server.
- Predicted grade: map percentage score through teacher-calibrated `grade_boundaries`, explicitly badged as an estimate.
- `/progress`: free users see basic per-topic accuracy; paid users see predicted grade trend, weakest topics, and targeted practice queue.

**Exit:** student completes a timed paper on mobile and receives instant marking, predicted grade, and weak-topic breakdown.

## Sprint 7 (Week 7): Polish and paid switch

- `/admin`: user search, `is_paid` toggle, role assignment, content pipeline metrics, and reported-question triage.
- Paywall UX: clear free-quota counters and paid-feature states across `/practice`, `/papers`, `/progress`, and `/tutor`, backed by server enforcement.
- Performance: test on low-end Android viewport over throttled 3G; target LCP < 2.5s. Default to React Server Components, lazy-load KaTeX CSS/fonts where needed, serve compressed diagrams from `question-assets`.
- Accessibility: semantic form controls, keyboard navigation, focus states, WCAG AA contrast.
- Resilience: graceful handling of Claude/network timeouts, offline autosave recovery during papers, expired auth sessions.
- Security pass: audit all RLS policies, verify zero answer leakage in network payloads before submission, rate-limit `/api/*`, verify `server-only` boundaries, clean `npm audit`.
- Quality loop: nightly Inngest cron recomputes empirical question `difficulty` from student attempt accuracy and demotes questions with ≥3 open reports back to `draft`.
- Marketing pages `(marketing)`: landing page ("Know your grade before the exam"), free vs paid comparison, and OpenStax CC BY attribution page.
- Playwright E2E suite covering core student, teacher, and paywall flows.

**Exit:** zero P0/P1 bugs, E2E suite green, full journey verified on mobile.

## Sprint 8 (Week 8): Pilot

- Provision pilot class accounts (toggle `is_paid = true` for pilot cohort if testing full paid experience).
- Run a 30-minute onboarding walkthrough with the partner school teacher.
- Daily ops check: error logs, Anthropic/Voyage spend, marking edge cases, reported questions.
- Collect structured feedback: in-app prompt after paper completion plus end-of-week student/teacher survey.
- Measure pilot KPIs: weekly active students, questions attempted per student, timed papers completed, question report rate, tutor messages per active paid student, topic score delta.
- Post-pilot review: finalise PKR pricing, JazzCash/Easypaisa payment scope, and post-MVP roadmap.

**Exit:** pilot metrics report and prioritised post-MVP backlog.

## Content track (runs in parallel)

| Week | Target (per subject) |
| --- | --- |
| 1 | Topic map complete and verified by a subject teacher |
| 2 | Open-licensed sources ingested; 10–20 deterministic templates implemented per subject |
| 3 | 150 drafts generated, 50 approved |
| 4 | 250 approved |
| 5 | 350 approved |
| 6 | 450 approved; paper blueprints and teacher-set grade boundaries finalised |
| 7 | 500 approved (pilot target: 1,000 total across Maths 4024 and Physics 5054) |

Track weekly: teacher approval rate, median review time per item, and top rejection reasons (fed back into drafting prompts).

## Testing strategy

- **Unit (Vitest):** `lib/marking/*` (MCQ, numeric tolerances, sig figs, units, short-answer normalisation), template generators, grade-boundary mapping, `Asia/Karachi` quota calculations.
- **Database / RLS:** scripted tests using anon, student (free & paid), teacher, and admin clients verifying row visibility, column hiding on unsubmitted questions, and privilege escalation blocks (`role`, `is_paid`).
- **End-to-end (Playwright):** sign-up → topic practice → instant feedback → 10/day cap; timed paper → autosave → submit → predicted grade; teacher review approval flow.
- **AI evals:** fixed benchmark of 25 syllabus points checking Zod schema pass rate, template/math accuracy, and tutor alignment with mark schemes.

## Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Teacher review bottleneck | Lock reviewer hours by Week 2; prioritise parametric templates so 1 approval yields many practice variants |
| Incorrect AI answers | Code computes answers for parametric templates; mandatory teacher approval gate; one-click student reporting |
| Answer leakage to client | Expose student questions only via security-invoker view/RPC stripping `answer`, `mark_scheme`, `worked_solution` |
| Unbounded AI cost | Provider spend caps, per-user daily tutor limits, token logging per thread |
| Predicted grade trust | Explicitly badge as an estimate; calibrate boundaries with O Level teachers |
| Copyright compliance | Never ingest Cambridge past papers or mark schemes; store licence and attribution per source |

## Decisions needed

- [ ] Teacher reviewer capacity (hours/week) — needed by Week 2
- [ ] Pilot class size and start date — needed by Week 6
- [ ] Production domain — needed by Week 7
- [ ] Edexcel IGCSE expansion — post-MVP
