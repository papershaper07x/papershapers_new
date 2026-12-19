# Paper Shapers

See the [28 November 2026 release handoff](docs/production/README.md) for the outgoing release and its remaining launch checks. One Next.js application contains core Home, Study, Nearby and the static Play collection. The deployment uses **Vercel (web) + FastAPI (Render) + Neon PostgreSQL**.

## Local services with Neon

The local web and API can use the same reviewed Neon database with separate restricted runtime accounts. Set the web `DATABASE_URL` in ignored `.env.local` and API `DATABASE_URL` in ignored `backend/.env`; keep their `BACKEND_SHARED_SECRET` values identical and the web `BACKEND_ORIGIN` pointed at the local API. Restart both services after changes. Keep the owner `MIGRATION_DATABASE_URL` only in `backend/.env` for explicit operator steps. Existing local database contents are not imported automatically. Restore only the `DATABASE_URL` entries from ignored environment-file backups to reverse a local connection switch, retaining the matched service secrets, without altering database records or hosted-role passwords.

For a Google sign-in failure after returning from Google, see the [callback recovery and database checks](docs/production/02-vercel/README.md#google-callback-troubleshooting).

If the Render image builds but startup logs show a Neon quota error, follow the [quota recovery runbook](docs/production/02-vercel/README.md#neon-quota-suspension).

## Study generation troubleshooting

The Study worker now waits in memory while idle instead of querying Neon periodically. A new paper request wakes it. Following a crash, an owner can reopen a queued or expired job to resume recovery. See [resource planning](docs/RESOURCE_PLAN.md).

For rollout readiness, environment settings and verification evidence, see the [production handoff](docs/production/README.md). Acquisition checks for the Class 10 and 12 practice starters are in the [promotion runbook](docs/production/05-marketing-promotion/README.md).

Signed-in planner visits can start a brief backend readiness request between 8 a.m. and 9 p.m. India time. Ordinary planner use works at night. See [free-host activity and recovery](docs/RESOURCE_PLAN.md).

Full-paper status now opens at a private URL and can be found again from the study desk. Empty-cache local worker runs completed both full Maths mocks with three live model calls each. Verify the deployed provider and educator review before promoting either grade. See [the full-paper release checklist](docs/FULL_PAPER_GENERATION.md).

The [personal Gemini pilot](docs/STUDY_PERSONAL_GEMINI.md) ships disabled. The runbook covers deployment eligibility, the optional database migration and grants, and how to evaluate a new Gemini model before using it for papers.

28 October full-paper update: [generation architecture and release guide](docs/FULL_PAPER_GENERATION.md). Output-aware batches, slot-only repairs and durable board/practice checkpoints reduce repeated work; identical active briefs reuse their job. The planner shows real progress and the reader adds section navigation, chapter coverage and preparation details. Daily account slots are now ten, with default site caps of 100 calls/day and 1,000/month plus per-paper ceilings. Deploy/restart backend before web; hosted environment overrides need an explicit update. No migration or dependency was added.

If generation fails before contacting an AI provider, confirm that the API database has migration `0008_llm_budget` and its runtime grants. Keep `DATABASE_URL` restricted; place the owner connection only in local `backend/.env` as `MIGRATION_DATABASE_URL`. See [backend troubleshooting](backend/README.md#practice-generation-troubleshooting) for the reviewed migration and restart workflow. The planner now generates chapter-practice papers in validated batches; the paper view and A4 print layout use exam-style sections and right-margin marks. Official subject blueprints remain separate from adapted 40/80-mark chapter practice.

## Start here

28 October services update: operator-supplied Better Stack and core Home Cloudflare public identifiers are wired into production-only, consented public-page monitoring. Browser errors are scrubbed; private workflows do not start these tags. Separate portal beacon tokens remain optional. See [the setup guide](docs/FREE_SERVICES_SETUP.md) for Google/Bing sitemap submissions, disable switches and deployed acceptance. Read-only provider authentication succeeded; no inference or production deployment was performed.

- [Free services setup](docs/FREE_SERVICES_SETUP.md): exact Better Stack settings, UptimeRobot, Google/Bing verification, opt-in Cloudflare traffic measurement and backend OpenRouter/Workers AI configuration. Replace any exposed provider key before use. No external setup or deployment is implied.

- [Production launch handbook](docs/production/README.md): ordered development, deployment, operations, SEO, marketing, ads and growth steps.
- [Production audit and open launch gates](docs/PRODUCTION_AUDIT.md): what is implemented, verified, unresolved and externally dependent.
- [Local verification evidence](docs/MARKETPLACE_TEST_REPORT.md): deterministic tests, browser checks and their limits.
- [Marketplace business decisions](docs/MARKETPLACE_BUSINESS_MODEL.md): zero commission, direct discovery, honest activity signals and planned funding.

A local green build does not certify production readiness. Commercial hosting eligibility, actual Neon roles/restore, TLS/OAuth, provider safety, legal/operator arrangements and deployed acceptance remain required. No deployment, DNS change, ad activation or purchase is implied by this README.

## Products and stable URLs

| Host                        | Root behavior              | Stable product routes    |
| --------------------------- | -------------------------- | ------------------------ |
| papershapers.in             | Core homepage              | /                        |
| study.papershapers.in       | Internal rewrite to Study  | /papershapers, /syllabus |
| marketplace.papershapers.in | Internal rewrite to Nearby | /noticeboard             |

The shared logo returns to core Home; portal navigation stays inside that portal. Public browsing is allowed. Study private work, teacher hosting, marketplace posting, saving, reporting and reservations use the appropriate account/session checks. Student room entry has its own scoped attendee flow.

One shared identity supports password sessions and Google OAuth. Production sibling domains sharing cookies must all be trusted. Exact Google callback URLs must be configured for every actual hostname. Provider secrets never reach browser code.

## Implemented behavior

Study includes class/subject/chapter planning, private queued paper generation, attempts/formative feedback, teacher rooms, published editorial/Journal pages and optional gated billing/mobile installation. Generated content is practice support, not official CBSE material or certified marking. Journal submissions remain pending until operator publication.

Nearby includes India state/city presets and custom towns, category/keyword search, optional approximate H3 distance filtering, reviewed text/compressed images, private pending submissions, owner withdrawal, reports/blocks and one-person free reservation requests. Organisers confirm or decline; visitor updates live in the dashboard. There is no email/SMS/push delivery, ticket guarantee or venue payment handling. Public engagement counts represent account actions, not verified humans or footfall. Dummy previews are labelled and non-bookable.

The marketplace charges no transaction commission or reservation request fee. Venue charges and taxes can apply. Third-party ad scripts are off; ads.txt requires a real configured publisher ID. Study Plus is separate. New paid checkout and advertising need their own acceptance gates. No fee-based Buy Me a Coffee integration was enabled under the free-only requirement.

## Local development

Use Node 22.13+ and Python 3.11+. Follow [the development steps](docs/production/01-development/README.md) and [RUNBOOK.md](RUNBOOK.md).

```powershell
npm ci
# Configure ignored .env.local and backend/.env from the examples.
# Install backend/requirements.txt in the project's Python environment.
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --no-access-log
# In another terminal:
npm run dev
```

Windows wrappers are run.ps1 and backend.ps1. Normal dev URL is http://localhost:3000. The Python backend needs its approved curriculum source; see [backend/README.md](backend/README.md). Its Docker image includes data/curriculum_store.sqlite; verify availability/licensing and actual reader behavior before release. Large source CSVs/instructions, downloaded PDFs and private runtime stores remain outside the web deployment.

Use PostgreSQL for persisted application data. SQLite is an offline backend test adapter; PGlite is a disposable integration-test database, not production persistence.

## Database and deployment

Quota fix rollout: deploy Render before Vercel. Daily account allowance now counts backend-owned completed work and active reservations; failed work releases capacity and old web attempt counters are ignored. No migration or manual counter deletion is required. The site-wide provider-call budget still counts outbound failures and can independently pause generation; see `docs/AI_COST_CONTROLS.md`.

The same release fixes PostgreSQL worker queries containing literal SQL percent wildcards. Run `npm run test:postgres:study` after installing backend Python dependencies: it uses disposable local PGlite over the PostgreSQL wire protocol to test the Python worker, quota admission and failure recovery without contacting Neon or AI providers.

Web functions run in Vercel Singapore (`sin1`), near the current Neon `ap-southeast-1` database. Change this single region if the database moves. Shared navigation avoids automatic page prefetching; Study has a streamed loading state. Session lookups are deduplicated only within a server render, never cached between users. Editorial guide seeding runs only when Journal content is read, not during sign-in or other database access. Public curriculum backend responses are cached on the server for one hour; API responses remain `no-store`, including errors and private work. Redeploy Vercel to activate these optimisations; the build machine may still report `iad1` because build and function regions differ.

Neon pooled connections use transaction-local statement timeouts in both the web application and backend. If an older deployment fails with `unsupported startup parameter ... statement_timeout`, deploy the updated code on Render and Vercel; keep the existing pooled runtime URLs.

Use a separate Neon branch for preview. Apply migrations through 0013 with an operator/direct credential, then grant restricted runtime roles. The migration runner prefers MIGRATION_DATABASE_URL, serialises runners and commits atomically. Reapplied idempotent migrations can still take schema locks; review maintenance timing.

```powershell
# Inject the owner credential only into this trusted operator/CI step.
npm run db:migrate:postgres
# Remove owner credentials before invoking a Vercel build/deployment.
```

Do not place MIGRATION_DATABASE_URL in the Vercel project. Its prebuild now validates configuration and existing schema without mutations. Ordinary project variables can reach both build and runtime. All hosted schema mutations are separate operator/CI steps; there is no legacy host build path.

Production public navigation values are:

```dotenv
NEXT_PUBLIC_HOME_ORIGIN=https://papershapers.in
NEXT_PUBLIC_STUDY_ORIGIN=https://study.papershapers.in/papershapers
NEXT_PUBLIC_MARKET_ORIGIN=https://marketplace.papershapers.in/noticeboard
```

Use a pooled restricted DATABASE_URL, DATABASE_POOL_MAX=1, actual HTTPS BACKEND_ORIGIN, matching high-entropy BACKEND_SHARED_SECRET, REQUEST_LIMITS_ENABLED=true and MARKETPLACE_ENABLED=true. Preview also requires an actually isolated database and PREVIEW_DATABASE_ISOLATED=true. Full variables, grants, domains and rollback steps are in [the deployment README](docs/production/02-vercel/README.md).

Keep the persistent Python worker on its current service. Free services can sleep and lack the availability/backup guarantees required by some launches. Vercel Hobby is personal/non-commercial: choose commercial-eligible hosting before this business goes public. Do not assume distributing services across free plans removes those terms or operating costs.

## Verify changes

Keep `eslint-config-next` on the same release as Next.js (currently 16.4.3), with ESLint 9. Commit both `package.json` and `package-lock.json` after dependency updates so Vercel can install with plain `npm ci`; do not bypass peer checks with `--force` or `--legacy-peer-deps`.

```powershell
npm run lint
npm test
npm run backend:test
npm run audit:deployment
npm run test:e2e:marketplace
```

`npm test` includes the required production build. The end-to-end runner uses an isolated local database and stubbed AI transport. Run it after building. Stop production previews before modifying their .next output. Production Turbopack filesystem caching is disabled after a reproduced stale PostCSS issue; a regression test verifies new responsive styles reach build artifacts.

The deployment trace audit checks a 200 MiB review budget and private/backend material; local Windows traces do not prove Linux/Vercel bundle size or hosted RSS. Real device, provider, Neon concurrency/grant/restore and payment acceptance remain separate gates.

## Repository map

The [23 October 2026 SEO audit](docs/SEO_AUDIT_2026-10-23.md) records live root/Study/Nearby checks, canonical and sitemap findings, curriculum content issues, and the remaining Search Console/performance checks. It is an audit, not a record of deployed SEO fixes.

The [SEO implementation runbook](docs/SEO_IMPLEMENTATION.md) covers public redirects, per-site sitemaps, offline curriculum discovery, source-based labels and external acceptance. Refresh discovery after curriculum changes with `python scripts/export-seo-curriculum.py`; verify the running site with `node scripts/audit-seo.mjs http://localhost:3000 work/seo-verification.json`.

| Path                             | Responsibility                                                    |
| -------------------------------- | ----------------------------------------------------------------- |
| app/components, app/globals.css  | Shared brand, layout and responsive styles                        |
| app/papershapers, app/syllabus   | Study, Journal, curriculum, rooms and private workflows           |
| app/noticeboard                  | Nearby discovery, posting, details and local desk                 |
| app/api                          | Same-origin web adapters and authenticated mutations              |
| backend/app                      | FastAPI generation, queue, judge and provider budgets             |
| db, database/migrations          | PostgreSQL adapter, service contracts and additive schema         |
| scripts                          | Migration, preflight, moderation, packaging and isolated tests    |
| mobile/android, public/downloads | Deliberate Android source/public signed artifact; no private keys |
| docs/production                  | Current launch, promotion, monetisation and growth instructions   |

Additional references: [system design](docs/SYSTEM_DESIGN.md), [resource bounds](docs/RESOURCE_PLAN.md), [database](database/README.md), [Study](app/papershapers/README.md), [Nearby](app/noticeboard/README.md), [billing](docs/PAYMENT_ACTIVATION.md), [observability](docs/OBSERVABILITY.md), and [Vercel deployment](docs/production/02-vercel/README.md).


The home page now directs visitors to Study or Nearby immediately. Study highlights chapter practice, board preparation, and the steps from choosing a paper to opening it.


## Play

Play is available at `/play/index.html` after `npm run dev` or `npm run build`. Its independently runnable source is in [play](play/README.md); predev and prebuild copy browser assets to generated `public/play/`. Brain games run locally without a backend, while the 3D experiences load their existing pinned Three.js module from a CDN. No separate Play service or database is needed.
