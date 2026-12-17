# Local backend

Personal Gemini credentials persist in PostgreSQL and are decrypted in the worker as needed. The feature ships disabled. See the [pilot runbook](../docs/STUDY_PERSONAL_GEMINI.md) for backend requirements, database grants and encryption key management. The default Gemini model is now `gemini-3.8-flash`. An explicit `GEMINI_MODEL` setting still takes precedence.

Board papers normally use two writing calls and a separate solve/check. Practice uses output-aware groups. Both retain per-slot acceptance and repair. Both practice and board mocks checkpoint accepted work; board solve/check remains mandatory and is grouped by actual payload size. Identical active account briefs share one job. Daily allowance is ten; default site calls are 100/day and 1,000/month, with ten calls per practice run and five per board job, including failed outbound attempts. Owner-only progress is additive to the v1 job contract. See [architecture, limits and rollout](../docs/FULL_PAPER_GENERATION.md). Restart the API after updating code or environment settings.

28 October: `WORKER_AI_CLOUDFARE` is accepted as an alias for the private Workers AI API token; nonempty `CLOUDFLARE_API_TOKEN` takes precedence. The account ID is still separate. Current local canonical credentials authenticated successfully through read-only provider endpoints, without inference. Provider order remains explicit and the unchanged two-attempt ceiling is shared across configured vendors.

Optional OpenRouter/Workers AI setup, private environment variables, model selection, unchanged budgets, liveness endpoints and the exposed-key replacement procedure are in [the services guide](../docs/FREE_SERVICES_SETUP.md). `OPENROUTER_KEY` is accepted, but key presence alone does not activate a provider. Choose its model and explicit provider order; restart after changes. Existing Gemini configuration is retained. Review routers share Groq pacing, including numeric Retry-After cooldown. Practice cache/checkpoints fingerprint source context and guidance; restart after replacing curriculum files. No migration or new dependency is required.

Curriculum labels recover explicit numbered chapter headings from installed text and sort naturally. Original records and legacy selection strings are preserved; both old and cleaned briefs match the same source context. The scraper uses the same parser. Refresh the web discovery snapshot after changing class/subject coverage; see [SEO operations](../docs/SEO_IMPLEMENTATION.md). No provider calls or schema migration are needed for these corrections.

This directory is the independently deployable FastAPI service. It uses PostgreSQL whenever `DATABASE_URL` is configured and retains SQLite as an isolated test fallback. Production targets Render with Neon PostgreSQL. The configurable language-model router is server-only and does not depend on copied legacy projects.

## Run locally

```powershell
.\backend.ps1 setup
.\backend.ps1 run
```

The API listens on `http://127.0.0.1:8000`. In a second terminal run the web application with `.\run.ps1 dev`. The web server proxies browser requests to the API, so provider credentials never enter client JavaScript.

Useful commands:

```powershell
.\backend.ps1 test
.\backend.ps1 health
```

## Configuration

The PostgreSQL adapter escapes literal SQL percent signs before converting question-mark bind parameters for psycopg. This is required for the worker's `LIKE 'job-running:%'` query; without it, PostgreSQL jobs can remain queued although startup/health succeeds. `npm run test:postgres:study` exercises the worker over an isolated local PostgreSQL-compatible socket with mocked generation.

Daily Study admission is enforced here from account-owned generated-paper and attempt rows, with an atomic per-account reservation before provider work. Failed jobs and feedback do not use the ten daily slots; active jobs reserve capacity, and completed results remain charged. Synchronous crash reservations have bounded leases. This is independent of the site's persistent provider-call ceiling, which still charges failed outbound calls. Deploy the backend before the web proxy when changing these limits.

Neon pooled runtime URLs are supported. The database adapter applies its 10-second statement timeout with `SET LOCAL` inside each transaction, rather than sending unsupported startup options to the pooler. Keep using the restricted runtime role; this fix does not require changing database credentials.

`backend/.env.example` is the complete configuration contract. `backend/.env` is local-only and ignored by Git.

- `LLM_PROVIDER_ORDER=gemini,groq,nvidia` controls the explicit real-provider sequence. Only configured providers are contacted. A request starts with the first provider and moves to the next only after every key in the current provider's ring fails. This is deterministic fallback, not an agent loop.
- `GEMINI_API_KEYS`, `GROQ_API_KEYS`, and `NVIDIA_API_KEYS` each accept one key or a comma-separated local development key ring. Each provider rotates its starting slot and retries its remaining slots after a failure. The singular `*_API_KEY` names are accepted as compatibility aliases. Model names live in `GEMINI_MODEL`, `GROQ_MODEL`, and `NVIDIA_MODEL`.
- `STUDY_GENERATION_CACHE_HOURS` sets the expiry of an identity-free, validated paper cache entry. The cache is written after a successful real generation and read **only** after every configured provider fails. It never shares a paper ID, account, response, attempt, or score. `STUDY_GENERATION_CACHE_VERSION` is part of the cache fingerprint; change it when paper prompting or source data changes materially.
- `ALLOW_MOCK_FALLBACK=false` is the default: actual runs fail clearly when no configured model returns a valid structured paper. Set it to `true` only for automated tests or isolated UI work.
- `BACKEND_SHARED_SECRET` is required for every private Study paper route (create, retrieve, attempt, result, and feedback). Use the same high-entropy value in `backend/.env` and the root `.env.local`; do not expose it to the browser.
- `BACKEND_ALLOWED_ORIGINS` scopes direct browser access; normally the browser uses same-origin web proxies.
- `STUDY_CURRICULUM_CSV_PATH` points to the existing local Paper Shapers chapter-content data. The catalog and generation request both validate class, subject, and chapter values against that source; associated local paper-setting guidance is supplied to the model when available.

Copy matching non-public values into a root `.env.local` as `BACKEND_ORIGIN` and `BACKEND_SHARED_SECRET`. Never put model keys in a `NEXT_PUBLIC_*` variable.

### Provider setup and response contract

Create keys in the provider account consoles; do not paste them into source files, issue trackers, or the browser. The backend never returns them, logs them, or sends them to client JavaScript.

| Provider | Key variable | Default model | API response accepted by the router |
| --- | --- | --- | --- |
| Gemini | `GEMINI_API_KEYS` | `gemini-3.8-flash` | Gemini `generateContent` JSON, with text extracted from candidate parts |
| Groq | `GROQ_API_KEYS` | `openai/gpt-oss-20b` | OpenAI-compatible `choices[0].message.content` JSON text |
| NVIDIA NIM | `NVIDIA_API_KEYS` | `nvidia/nemotron-3-super-120b-a12b` | OpenAI-compatible `choices[0].message.content` JSON text |

All providers receive the same bounded source-context prompt and must return a JSON object. The Groq adapter uses JSON mode with hidden reasoning tokens and an 8,192-token completion ceiling so its response remains parseable while leaving room for a full paper. The Study service normalises a section-grouped paper when possible, then requires question IDs, question text, answer outlines, numeric marks, and the requested timing/total before it saves anything. A response that fails this validation is treated as a failed provider result, so the router can try the next configured key or provider; it is never shown or persisted. It does not use a template or mock paper in a normal run.

Use the provider's dashboard to create a personal development key and check its live rate limits. Free access is account-, region-, model-, and quota-dependent, so the router treats rate limits, model removal, and timeouts as provider failures rather than promising a provider will always be free. Gemini documents free-tier access and per-project limits; NVIDIA documents developer-program prototype access; Groq's current models and limits are shown in its console. See [Gemini billing](https://ai.google.dev/gemini-api/docs/billing), [Gemini rate limits](https://ai.google.dev/gemini-api/docs/rate-limits), and [NVIDIA NIM quickstart](https://docs.api.nvidia.com/nim/re/docs/api-quickstart).

## Current routes

| Route | Purpose | Persistence |
| --- | --- | --- |
| `GET /health` | API, database, and configured provider status | none |
| `POST /v1/study/papers` | Generate a half (40 mark) or full (80 mark) structured paper, with recovery-only cache | `generated_papers`, `generated_paper_cache` |
| `GET /v1/study/papers?user_id=…` | Paper history for the authenticated web user | read-only |
| `GET /v1/study/catalog` | Installed class/subject/chapter catalog from local source data | none |
| `GET /v1/study/papers/:paperId?user_id=…` | Owner-scoped full paper view | `generated_papers` |
| `POST /v1/study/papers/:paperId/attempts` | Store responses and create formative feedback | `paper_attempts` |
| `GET /v1/study/papers/:paperId/attempts/:attemptId?user_id=…` | Owner-scoped formative result | `paper_attempts` |
| `GET /v1/marketplace/listings` | Area/interest/freshness-ranked illustrative listings | `marketplace_listings` |

PostgreSQL is the normal local and hosted persistence layer. SQLite remains only for isolated backend tests. Slow generation/ingestion should move behind a job queue as traffic grows; route schemas can remain stable.

## Render deployment boundary

`backend/Dockerfile` is the production container boundary and accepts Render's `PORT` value. The repository root must be used as its Docker build context. Do not deploy it with SQLite: the free instance filesystem is ephemeral. Follow [the deployment runbook](../docs/production/02-vercel/README.md).

Render receives LLM keys, `DATABASE_URL`, and `BACKEND_SHARED_SECRET`. It must never receive Google OAuth credentials. Vercel calls the API server-to-server; normal browsers never call the Render URL directly. Free instances sleep after 15 minutes and have an ephemeral filesystem, so the UI must handle cold starts and Neon must own every persistent record.

## Safety and product limits


For Study attempts, model-assisted feedback is accepted only when every generated question ID is present, every score is numeric, and no score exceeds that question's mark cap. Otherwise the API returns the local practice rubric. This protects result shape and mark bounds; it does not independently certify an academic answer as correct.





## Student assessment hardening — 9 October 2026

Production assessment validates question IDs, numeric finite scores and paper mark caps within the provider retry chain. Invalid reviews fail with 503; duplicate or unknown submitted IDs fail with 422. No production completeness-based fallback is saved. Explicit offline mock mode is still test-only. Question text and options accompany assessment context, and responses are treated as untrusted answers. `/version` returns the Render source commit and release label. See `docs/STUDENT_PLATFORM_AUDIT.md` for remaining persistence, job and readiness limits.

## Question diagrams
Generation accepts bounded version-1 diagram specifications and retries invalid output before persistence. Section normalization, generation cache keys, assessment prompts and review snapshots preserve diagrams. See `docs/QUESTION_CONTENT.md`; existing JSON storage needs no migration.

## Missing PostgreSQL migrations at startup

## Active API
The backend serves Study and marketplace routes only. Startup no longer requires retired pipeline migrations or seeds feed fixtures. Run `backend.ps1 migrate` using an owner credential to apply the one-time `0006_retire_portal.sql` cleanup on existing installations. Limited runtime credentials cannot drop owner-managed tables.

## Paper generation jobs
`POST /v1/study/generation-jobs` queues a validated brief and returns 202. `GET /v1/study/generation-jobs/{id}?user_id=...` returns queued/generating/ready/failed and requires the shared secret. Next.js supplies the signed-in user ID. The worker handles one generation at a time per API process. Identical active requests reuse their job. A second different full paper for the same account returns 409. Run limits are 420 seconds for half practice, 660 for full practice and 1,500 for board mocks, with a 60-second lease margin. Deploy the backend before the frontend. The synchronous endpoint remains available for existing clients.
Jobs use existing `generated_papers` columns, so no owner migration is needed. They stay out of paper readers, archives and assessment until status becomes generated. Graceful shutdown releases claims; a crash leaves a lease that can be reclaimed. Completed output replaces the queued brief at the same ID. Failed records remain private for diagnosis; logs include exception types without provider credentials or student content.

## Board mock draft lifecycle
Board profiles are versioned in board_profiles.py. CBSE 2026–27 Maths (041) at X Standard / XII is supported. Admission checks complete source coverage. A provider output-limit response can split an oversized writing batch within the same paper call budget. Only complete papers that pass solve/check can be saved. Existing paper JSON stores checkpoints and progress. Completed paper JSON retains source hashes/chunk offsets, private worked solutions and per-step marking. Public paper/history responses redact grading fields recursively. Submission binds structured OR choices to one selected rubric and carries case-study parts into assessment. Formative scores remain model reviews.

Operator export: `python backend/scripts/export_board_review.py --paper-id ID --user-id OWNER --output work/review.json`. This reads a private local/operator database and includes answer material; it is not a student download. Have an educator inspect complete papers, keys, subparts, alternatives, figures and timing. The export never changes review status. No reviewed or official-exam claim is made before that human work.

## Optional paid queue priority

Apply owner migration `0007_billing` before setting `BILLING_ENABLED=true`. The migration runner grants the configured backend runtime SELECT on `billing_orders`; Razorpay keys belong only to the web runtime. The queue checks paid unexpired membership grants from the database. Paid recent jobs precede free recent jobs, while jobs older than ten minutes rank first by age to prevent starvation. Running jobs are not preempted; provider latency and limits do not change. Contributions never grant priority. Keep the backend/web feature flags coordinated. See `docs/BILLING_AND_MOBILE.md`.

## Provider-call safety
Apply 0008_llm_budget and backend runtime grants before restart. Each outgoing call reserves shared persistent daily/monthly allowance, including failed keys and all providers. Defaults are 100/day, 1,000/month, two attempts per router invocation, 8,192 output tokens and 60,000 input characters. Set LLM_ENABLED=false to pause new router calls. See docs/AI_COST_CONTROLS.md for how to bound usage.


## Runtime tracing
The API logs JSON request status/duration under random request IDs; only the authenticated web service can propagate its own reference. Queue envelopes retain it through restarts. Worker and provider events include outcomes, durations and reported numeric usage. Use --no-access-log for Uvicorn; HTTPX URL logs are suppressed. Logs go to stdout, not the student database or a public endpoint. See docs/OBSERVABILITY.md.

## Marketplace review
POST /v1/marketplace/review uses the existing configured router and budgets. Strict review schema rejects uncertain/flagged/malformed approvals and disallows mocks. Text prefers configured Groq; images use Gemini inline WebP. Service authentication is required. See docs/MARKETPLACE_LAUNCH.md. Vercel migration applies to the Next frontend; keep this persistent worker service as-is until the Study queue is deliberately redesigned.

## Resource defaults
Use one API/worker process for the pilot. The Study worker checks the queue on startup and responds to enqueue or recoverable-job visits without idle database polling. A crash with an unexpired lease can require a later visit after the lease expires. Review concurrency is one with an 18-second deadline. PostgreSQL connection/statement timeouts are ten seconds; connections close after transactions. Details and free-host sleep tradeoffs: docs/RESOURCE_PLAN.md.

## Production audit
The Vercel migration does not move the persistent worker into web functions. Keep one backend process initially and validate pooled Neon connectivity, approved curriculum packaging/licensing, ALLOW_MOCK_FALLBACK=false, service authentication, provider quotas, restore and deployed memory. /version now labels the production-audit release; compare its commit with the web Vercel SHA during staging. Owner DB credentials belong in a separate migration step, never ordinary web functions. See docs/production/README.md.


## Practice generation troubleshooting

Chapter-practice generation uses six question slots, with a final singleton merged into the preceding batch (up to seven) per model response. The default plans need three calls for a half paper and five for a full paper before retries; site-wide call budgets are unchanged. Two attempts are available per batch by default. When several vendors are configured, the router reserves one attempt for another vendor instead of consuming the entire ceiling on one key ring. No partial paper is saved. Worker execution limits are 420 seconds (half) and 660 seconds (full), with a 60-second crash-lease margin; board-mock has a 1500-second execution limit to accommodate paced generation and independent verification.

A missing `llm_call_budget` relation or missing grants blocks calls before any provider request. This is service configuration, not invalid AI output. Confirm migration `0008_llm_budget` exists and the API role has SELECT/INSERT/UPDATE. Set `MIGRATION_DATABASE_URL` in ignored `backend/.env` to the owner connection for the same database, retain the restricted `DATABASE_URL`, and run `powershell -ExecutionPolicy Bypass -File .\backend.ps1 migrate` from the repository root. The migration runner verifies the target, applies pending migrations and grants in one transaction. Review pending migrations before running it. Restart the backend afterward. Do not expose owner credentials in chat, source control or frontend hosting variables.

Groq requests are spaced by `GROQ_MIN_INTERVAL_SECONDS` (default 60, bounded 0–120) within each API process to avoid spending retries on shared free-tier token throughput. Key rotation does not multiply an organization’s token allowance. Multiple independently deployed API processes still share the external provider limit; this pacing is not a distributed quota service. Existing per-batch attempts and site-wide call caps still apply. Earlier question text is explicitly excluded from later batches.

A configured key count is not an availability check. HTTP 401/403 rejects the credential or its access; verify metadata access and remove rejected local entries instead of increasing call caps or rotating hosted passwords. HTTP status diagnostics omit credentials and response bodies. A valid metadata response does not guarantee remaining generation quota.

The existing generation cache now checkpoints validated prefixes for retry. Checkpoints are revalidated against the slot plan and chapter order and contain no account or attempt IDs. Only complete papers are published. Complete checkpoints are consumed after the whole paper enters the cache. The full plan uses five batches (6/6/6/6/7); half uses three (6/6/5).

Schema rejection feedback is bounded to 160 characters and supplied to the next configured provider within the existing attempt ceiling. Logs show the local validator reason and HTTP status without raw response bodies or credentials.

Case-study slots now include mandatory per-question JSON shapes with three subparts carrying 1/1/2 marks, rather than describing parts as an optional generic field. Gemini 2.5 Flash thinking is bounded by `GEMINI_THINKING_BUDGET` (default 1024, never more than one quarter of the existing output cap), leaving room for complete JSON; other model families keep their existing configuration.
