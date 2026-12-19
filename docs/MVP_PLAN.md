# MockMate: MVP plan

Last updated 2026-12-19. Source: the MockMate plan doc.

## The idea

An online O Level exam practice platform for students in Pakistan. Students sit exam-style papers against the clock, get them marked straight away, and see clear worked answers and feedback. It is a practice platform, not a course: no teaching notes or videos. It costs far less than an academy. The first version covers O Level Maths and Physics, and a working MVP is due in about 8 weeks.

## How it works for a student

1. **Choose.** Pick a subject, then a full paper or a single topic.
2. **Sit it.** The questions load with a timer set to the real exam time.
3. **Get marked.** Answers are marked as soon as the student submits.
4. **See feedback.** Each question shows the score, the mark scheme and a step-by-step worked answer, with a note on where marks were lost.
5. **Track progress.** Scores build up per topic, showing weak topics and what to practise next.
6. **Ask the tutor.** Paid students can ask the AI tutor why any step works.

## Positioning

**Headline: "Know your grade before the exam."** After every timed paper, the student gets a predicted grade and the topics that would raise it.

| Academy | MockMate |
| --- | --- |
| Papers marked days later, or never | Marked instantly, showing where each mark was lost |
| The same past papers everyone has seen | Fresh questions every time |
| One teacher for 40 students | The next paper is built from the student's weak topics |
| Fixed class times | Practise anytime, even the night before the exam |
| Expensive | A fraction of the price |

**Where to find students:** Pakistan first, then Pakistani families in the Gulf (UAE, Saudi Arabia, Qatar) whose schools teach Cambridge O Level or IGCSE. Skip UK ads: UK students sit GCSE, not O Level. The closest rival is Save My Exams (IGCSE notes and questions); free past-paper sites like PapaCambridge are the habit to replace. None of them offer timed papers with instant marking and a predicted grade.

## Decisions so far

| Topic | Decision |
| --- | --- |
| Name | MockMate |
| Market | Pakistan, Cambridge O Level |
| Subjects at launch | Maths and Physics; A Level and more subjects later |
| Who pays | Student or parent, whoever chooses to |
| Model | A good free tier to build trust, then paid features |
| Content | AI drafts it from the syllabus and open-licensed books; teachers check it |
| Reviewers and pilot | Teachers and one class at a partner school |
| Later | Games and other engagement features |

## MVP features

The free tier must be good enough on its own that paying feels worth it.

| Feature | Free | Paid |
| --- | --- | --- |
| Topic practice sets, marked instantly with worked answers | 10 questions a day | Unlimited |
| Full timed papers in the real exam format | 1 a month | Unlimited |
| Progress by topic | Basic scores only | Predicted grade, weak-topic dashboard and practice plan |
| AI tutor chat on any question | No | Yes |

In the MVP, papers use questions a computer can mark exactly: multiple choice and numeric or short final answers. Longer written answers come later, because they need AI marking checked by teachers.

The pilot is free. "Paid" is a switch an admin turns on per student, so the paywall can be tested without taking payments yet.

## Content pipeline

AI writes the first drafts and teachers only approve or fix them, so nobody has to write questions from scratch.

1. **Topic map.** Break the Cambridge O Level Maths (4024) and Physics (5054) syllabuses into topics and sub-topics. This becomes the backbone everything hangs on.
2. **Source library.** Load open-licensed material such as OpenStax books (CC BY, credit required). Split it into chunks and store them with embeddings for search (the RAG part).
3. **AI drafts.** For each syllabus point, the AI writes questions in Cambridge's style (its command words, and method and accuracy marks), each with a mark scheme and a worked solution. Many Maths and Physics questions are templates: the numbers change each time, and code, not the AI, works out the answer, so the mark scheme is always right. The AI also builds full papers that match the real paper's format, marks and timing.
4. **Teacher review.** Teachers see a queue and approve, edit or reject each item. Only approved items reach students.
5. **Improve from use.** Questions most students get right are re-rated as easier, and questions students report are sent back to review.

Don't upload Cambridge past papers or mark schemes. They are copyrighted. Use the syllabus only as a guide to what to cover, not as text to copy.

## Tech stack

The whole system is in TypeScript, with free tiers to start. It is light on cheap phones and slow data. It is split into two repos: a **frontend** web app and a **backend** REST API, so a future mobile app can reuse the same API.

| Part | Choice | Why |
| --- | --- | --- |
| Frontend (`mockmate-frontend`) | Next.js (TypeScript) | Pages and UI only; no secrets |
| Backend API (`mockmate`) | Hono (TypeScript) on Node, REST under `/v1`, OpenAPI spec generated from Zod | Typed, fast, streams the AI tutor, reusable by a mobile app |
| API auth | Supabase access token sent as a Bearer token, verified against Supabase's JWKS | Backend knows who is calling and keeps row-level security in force |
| Styling | Tailwind CSS | Fast to build, small pages, mobile-first |
| Database | Supabase Postgres + pgvector | Structured data and RAG search in one place |
| Login and access | Supabase Auth + row-level security | Students, teachers and admins; free vs paid rules in the database |
| Files | Supabase Storage | Diagrams and images for questions |
| AI | Claude via the Anthropic TypeScript SDK | Question drafting and tutor chat |
| Embeddings | Voyage AI | Turns text into vectors for RAG search |
| Background jobs | Inngest | Long AI drafting runs off the main site |
| Hosting | Vercel (frontend) + a Node host for the API (Vercel functions or a Mumbai-region host, to be decided) + Supabase in Mumbai | Closest region to Pakistan |

Costs: the free plans are enough to build the MVP and run the pilot. Before charging students, expect about $45 a month: Vercel Pro ($20), because the free plan is non-commercial, and Supabase Pro ($25), because free projects pause after a week with no use.

Later: a mobile app, and payments through JazzCash and Easypaisa.

## Code structure

Two repos. The frontend holds pages and UI. The backend holds the API, all business logic, and the database schema.

```text
mockmate-frontend/                Next.js web app (no secrets)
├── app/
│   ├── (marketing)/              landing page, pricing
│   ├── (auth)/                   login, sign-up
│   ├── practice/[subject]/       topic sets, marked with feedback
│   ├── papers/[subject]/         full timed papers and results
│   ├── progress/                 weak-topic dashboard
│   ├── tutor/                    AI chat
│   ├── review/                   teacher queue: approve, edit, reject
│   └── admin/                    users, paid switch
├── components/                   shared UI (question card, timer, charts)
├── lib/                          env, Supabase auth clients, typed API client
└── proxy.ts                      session refresh and login redirect

mockmate/                         backend API (this repo)
├── src/
│   ├── index.ts                  server entry
│   ├── app.ts                    Hono app, CORS, error handling, /openapi.json
│   ├── config/                   validated env
│   ├── middleware/               JWT verification, role and paid guards
│   ├── lib/                      Supabase clients, generated DB types
│   ├── modules/                  one folder per feature, mounted under /v1
│   │   ├── health/  profile/  syllabus/
│   │   ├── questions/  practice/  papers/
│   │   ├── tutor/                streaming AI chat
│   │   └── admin/
│   ├── ai/                       Claude calls and prompts
│   ├── rag/                      chunk, embed, search
│   ├── marking/                  MCQ and numeric answer checks
│   └── inngest/                  background jobs: ingest sources, draft questions
├── supabase/
│   ├── migrations/               tables, pgvector, row-level security
│   └── seed/                     Maths and Physics topic maps
├── scripts/                      one-off tools (load source books)
└── docs/                         this plan and the sprint plan
```

Key data: **Subject → Topic → SyllabusPoint → Question** (status: draft, approved or rejected), plus **Attempt** (a student's answer and result) and **TopicScore** (a student's running strength per topic).

## 8-week build plan

Teachers start reviewing in week 3, so content and code grow side by side.

1. **Week 1: Foundation.** Project setup, login, and Maths and Physics topic maps loaded.
2. **Week 2: RAG library.** Load open-licensed sources, chunk, embed, and test search.
3. **Week 3: AI drafting + review queue.** Generate questions, mark schemes and worked answers; teachers start reviewing.
4. **Week 4: Practice.** Topic practice, instant marking, and the 10-a-day free limit.
5. **Week 5: AI tutor.** Chat grounded in approved content, with step-by-step answers.
6. **Week 6: Mocks + progress.** Timed papers, predicted grade and the weak-topic dashboard.
7. **Week 7: Polish.** Mobile testing on cheap phones, speed, bug fixes, and the paid switch.
8. **Week 8: Pilot.** One class at the school uses it; collect feedback.

Target content by the pilot: about 500 approved questions per subject.

## Not in the MVP

- Teaching notes and videos (this is a practice platform)
- Written and long answers with AI marking
- Real payments (JazzCash, Easypaisa)
- Parent progress reports
- Games and engagement features
- A Level and other subjects
- A mobile app

## Open questions

- [x] Platform name: MockMate
- [ ] Domain
- [ ] Exam board coverage: Cambridge only, or Edexcel too later?
- [ ] How many teachers can review, and how many hours a week?
- [ ] Pilot class size and start date
