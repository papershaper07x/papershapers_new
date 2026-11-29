# Production launch handbook

Audit date: 21 October 2026. Scope: core Paper Shapers, Study, Journal publishing and Nearby marketplace. This is the current launch entry point. Netlify build integration was removed on 22 October 2026. The Vercel guide includes hosted-site/DNS retirement; rollback uses compatible Vercel releases. Local tests establish code behavior, not production approval.

## Study release handoff — 28 November 2026

**Hold the push and the paid generator campaign.** The isolated acceptance checks passed. Hosted backend health, Neon access and reliable live completion for all four formats remain open.

The idle-worker change needs the post-reset recovery and compute checks in [Important follow-up](../RESOURCE_PLAN.md#important-follow-up-after-neon-quota-resets). Its long-term acceptance depends on the required recovery latency and production measurements.

The local candidate includes the outgoing health and consent changes, the Next.js and React security update, provider adapters, rate limits and output-aware batches, saved queue status and single active full-paper admission, improved math, diagram and print handling, the disabled personal Gemini credential pilot, and the public Class 10/12 Maths starters with official references and sharing. It also removes continuous background repainting, compacts assessment prompts, rejects scoring of blank answers and splits truncated board-verification and practice batches within the original request budgets.

| Area | Action before the production cutover | Verify after deployment |
| --- | --- | --- |
| GitHub | Review tracked and new source files against `origin/main`. Stage only the intended release. Since a main push may start production builds, confirm isolated preview acceptance and rollout order before pushing. | Check the intended SHA on GitHub and both runtimes. |
| Neon | Identify the actual preview and production branches in Neon. Keep separate restricted web and API roles and a direct owner URL for migration. Confirm existing migrations and grants with those roles. Migration `0014_study_gemini_credentials` is additive and needed only for the credential pilot. If applying it, grant table CRUD only to the Python runtime role. | Check schema versions, permitted writes, pooled authentication and a restore point. Keep the owner URL outside both runtimes. |
| FastAPI / Render | Deploy first with the existing root Docker context and approved curriculum data. Keep a single worker, PostgreSQL, matching `BACKEND_SHARED_SECRET`, and `ALLOW_MOCK_FALLBACK=false`. Set provider order and real limits based on reviewed capacity. Leave `STUDY_PERSONAL_GEMINI_ENABLED=false` for the school deployment and review managed Gemini eligibility too. | `/live` and `/version`, queue claim/recovery and a real half, full, and both board mocks. Check results and used call budgets. Confirm the backend survives its documented cold-start window. |
| Next.js / Vercel | Deploy the same reviewed SHA after the backend. Check HTTPS `BACKEND_ORIGIN`, matching shared secret and restricted pooled `DATABASE_URL`. Use separate Preview credentials and keep the personal Gemini flag off. Review plan eligibility and keep optional checkout paused until payment acceptance. | `/api/health`, `/api/release`, planner/status, paper and attempt privacy, login and output on phone. |
| Domains and discovery | All three public portals answered HTTPS during the read-only audit. Keep the current domain records unless Vercel explicitly requests a change. Verify all three OAuth callbacks and subdomain cookie boundaries. | Check both Maths starter canonicals, per-host sitemaps and robots, and URL Inspection for new public pages. Preserve preview noindex and private route access controls. |
| Rollback | Record the current web deployment, backend SHA, host settings and Neon restore point before cutting over. | Revert to compatible web/backend versions if needed. The additive credential table can remain. Never drop data to roll back code. |

The read-only hosted web check returned `bb0eaab84c7371e10eb82220807a3f406526f9c5`. The Study backend health proxy timed out initially and returned 503 on retry. The two locally configured database URLs did not establish a read-only connection, so live Neon grants and migration state remain unverified. A subsequent Render deploy log for `5ec230f` showed that the image built successfully and Neon rejected the pooled connection for exceeding quota. See [Neon quota recovery](02-vercel/README.md#neon-quota-suspension). The daytime warm-up uses an authenticated planner visit from 08:00 to 21:00 IST to send a throttled liveness request. An idle free service can still sleep between visitors. Use the [deployment runbook](02-vercel/README.md) for owner commands, the [eligibility and key rotation runbook](../STUDY_PERSONAL_GEMINI.md) for the optional isolated pilot, and the [promotion plan](05-marketing-promotion/README.md) before spending on traffic.

### Local acceptance evidence

| Area | Observed result |
| --- | --- |
| Builds and automated coverage | Production build, 72 web tests, 102 Python tests, PostgreSQL wire checks, 45 marketplace checks and production dependency audit passed locally. Lint reported nine warnings and zero errors. |
| Study browser matrix | Next.js, FastAPI and an isolated PostgreSQL-compatible store exercised 17-question/40-mark personal half practice, 31-question/80-mark managed full practice, and both 38-question/80-mark Maths board profiles. The simulated transport exercised provider-key failover, personal replacement and removal, truncated practice and verification batches, one seeded judge rejection/repair per board profile, print navigation rules, rendered math/diagrams, private feedback and account isolation. |
| Live chapter-practice checks | The Class 10 half and Class 12 full practice runs initially stopped on output truncation. After adding batch splitting, they accepted smaller responses and saved partial work. The free ERNIE endpoint then returned 429 after six and seven calls respectively (about 146 and 128 seconds). Neither run published a paper. |
| Live board paper checks | OpenRouter's free Particle endpoint returned 404 under the zero-price and data-collection constraints. The free ERNIE model repeatedly truncated its output at the configured limit. Both actual Maths board runs reached the 12-call ceiling with partial work still unpublished. Complete and review both grades on an eligible provider before promotion. |
| Live judge calibration | One free OpenRouter ERNIE response matched all six known verdicts, including rejection of three deliberately incorrect keys. Grade-level accuracy still needs an educator to assess a representative sample. |
| Performance | Static starter HTML was about 5.6 KB encoded and the loaded JavaScript around 148 KB encoded in the warm local Chromium run. Both starters fit at 390, 768 and 1,440 pixels, and continuous grid animation was absent. The Windows trace audit checked 81 manifests, with a largest trace around 7.2 MB. These are local measurements, not field Core Web Vitals or Linux deployment measurements. |

No commit was pushed and no hosted settings were changed. The live provider runs used disposable local stores and synthetic curriculum requests. Before rolling out, verify one eligible provider with enough capacity to finish all four formats under the documented ceilings. Inspect the two board papers and their marking schemes with an educator, then repeat the end-to-end check through the hosted preview.

## Execute in order

| Step | Guide | Owner | Exit evidence |
| --- | --- | --- | --- |
| 1 | [Development](01-development/README.md) | Developer | Build, tests, trace audit and reviewed release |
| 2 | [Vercel deployment](02-vercel/README.md) | Developer/operator | Isolated preview, grants, domains, rollback |
| 3 | [Security and operations](03-security-operations/README.md) | Operator | Moderation, consent, deletion, recovery |
| 4 | [SEO and editorial](04-seo-content/README.md) | Editor | Canonicals, webmaster ownership, original content |
| 5 | [Marketing and promotion](05-marketing-promotion/README.md) | Founder | Consent-based pilot and measured outcomes |
| 6 | [Ads and revenue](06-ads-revenue/README.md) | Founder/operator | Publisher approval, eligible inventory, billing acceptance |
| 7 | [Growth roadmap](07-growth-roadmap/README.md) | Product owner | Evidence-based priorities and capacity |

## Release decision

**Not approved for unrestricted public/commercial launch yet.** The code has a functional local implementation. No Vercel account, live Neon branch, DNS, legal identity, ad approval or live payment acceptance was verified by this audit. No services were purchased or deployed.

### P0: required before public launch

- Select commercial-eligible Vercel hosting. Zero commission does not make a business marketplace personal use.
- Migrate an isolated Neon preview branch; grant restricted roles; verify actual pooled connections and restore a backup.
- Keep database-owner credentials outside Vercel. Its build preflight is now read-only and rejects unsafe configuration or missing schema.
- Configure HTTPS origins, backend secret, OAuth callbacks, domain ownership/TLS and provider budgets. Compare web/backend release SHAs.
- Resolve adult/minor onboarding, guardian/school permission where applicable, publication consent and AI provider processing before marketing child accounts.
- Assign staff for reviews, reports, appeals, corrections, deletion and incidents; complete adversarial content/moderation evaluation.
- Prove deployed Study generation, teacher-room authorization, reservation decisions and failure recovery.
- Configure edge abuse protection. Email/account quotas do not stop account farms or distributed traffic.
- Keep new paid checkout and third-party ads disabled until their separate acceptance gates pass.

### P1: controlled pilot

Password verification/recovery, full reviewer UI, reservation inventory/time slots, out-of-app notifications, retention jobs, deployed load measurements and historical inbox pagination. Manual workflows support a small pilot only with actual staffing and response handling.

### P2: growth

Local languages, accessibility improvements, organiser verification, useful locality pages and fixed-price sponsorships. Delivery, ticketing, merchant payments and verified news would be separate product decisions.

## Audit changes

Journal origin/byte/quota controls; private no-store/noindex and baseline security headers; preview indexing suppression; bounded public content sitemap with curriculum timeout; read-only Vercel configuration/schema checks; an atomic migration runner that honors the owner URL; Vercel release SHA reporting; local deployment trace audit; corrected hosting/domain documentation.

See [audit findings](../PRODUCTION_AUDIT.md), [business decisions](../MARKETPLACE_BUSINESS_MODEL.md), and [local verification](../MARKETPLACE_TEST_REPORT.md).
