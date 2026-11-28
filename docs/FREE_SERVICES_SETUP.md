# Free services setup — 28 October 2026

This guide targets the current proof of concept: one Next.js application on Vercel, a separate Python API/worker, and Neon. These are setup instructions, not evidence that external accounts or production were configured. No paid request, DNS update, hosted migration or deployment was performed by this change.

## 28 October update and current setup

The operator reports the OpenRouter key was replaced, Better Stack collection switches were disabled, and UptimeRobot was configured. Read-only checks returned HTTP 200 for OpenRouter key authentication and the Workers AI account/model catalogue; no inference was performed. Existing canonical Workers AI token/account variables and an explicit free OpenRouter model are present locally. `WORKER_AI_CLOUDFARE` is now accepted as an alternative token variable. The current provider order still starts with Groq/Gemini; Workers AI credentials alone do not change selection.

The supplied public Better Stack application token and Home Cloudflare beacon are now wired into production-only optional public-page consent. An older Cloudflare-only acceptance does not start Better Stack: the choice version was renewed. Error hooks strip raw messages, identity, requests, breadcrumbs and source context. No replay/click/console/fingerprint capture should be enabled in the remote Better Stack settings.

The Google screenshot shows the domain property already has historical search data; it is not waiting for domain setup. Open **Sitemaps** in its left menu and submit the three full sitemap URLs in section 5. Then use **URL inspection** for a public landing URL. No Google Cloud Console project is required for those steps. The Bing screenshot is its data-preparation screen; once a site is added, Bing says initial analytics usually takes 48 hours. Open its menu → Sitemaps, submit/confirm the URLs and check later rather than recreating verification.

Live sitemap checks returned HTTP 200 and XML: Home 108 URLs, Study 12, Nearby 5. Those are observed snapshot counts, not promises of completeness or indexing. Production `/api/health` still returned 404; redeploy the web before selecting this new endpoint in UptimeRobot. No alert-delivery or search-console submission was performed on the operator account.

## What is ready in the repository

| Capability | Implemented | Operator action still required |
| --- | --- | --- |
| Homepage terms acknowledgement | Versioned acknowledgement in this browser, separate from analytics | Deploy web. This is not account-linked consent evidence, age verification, or an access gate. Deep links remain usable. |
| Optional traffic measurement | Cloudflare beacon after explicit opt-in, selected public landing pages only | Create Web Analytics sites, configure the public token, deploy and check the dashboard |
| Better Stack | Consented public-page head bootstrap and scrubbed browser-error hook | Keep confirmed remote capture settings off; redeploy and verify real ingestion |
| Uptime | `/api/health` web and `/live` backend liveness routes | Configure one monitor service and verify delivery to your own email |
| OpenRouter | Server-side adapter accepts `OPENROUTER_KEY`; explicit free-model guard | Revoke the exposed key, replace it privately, choose a model and provider order |
| Workers AI | Backend REST adapter; no frontend migration needed | Create limited token, copy account ID, choose model/order, restart backend |
| Reliability | Shared Groq pacing for Study/review, numeric Retry-After cooldown, source-aware practice recovery | Deploy backend first; verify representative jobs |

There are no Clarity scripts, new packages or migrations. Better Stack includes its own browser SDK; its recording features are controlled by the confirmed remote settings. Existing Gemini/NVIDIA settings are not changed. New adapters do not add themselves to the provider order. Existing global limits are unchanged.

Validation also found a security advisory against the existing Next.js 16.4.0 release. Next.js and its matching lint configuration were patched to 16.4.3 with a lockfile update. Deploying the patched web build is required for hosted instances to receive that fix.

## 1. First replace the exposed OpenRouter key

The operator confirmed the previously exposed key was replaced, and read-only authentication succeeded. The following remains the procedure for any future exposed key: In OpenRouter, open Settings → API Keys, revoke that key and create a replacement. Disable automatic credit top-ups and set any key/account spending limit available to you. Do not send the replacement through chat or put it in a `NEXT_PUBLIC_` variable.

Edit ignored `backend/.env` privately:

```dotenv
OPENROUTER_KEY=REPLACEMENT_KEY_ONLY_IN_THIS_IGNORED_FILE
OPENROUTER_MODEL=EXACT_CURRENT_MODEL_ID_ENDING_IN_:free
OPENROUTER_FREE_ONLY=true
```

The uppercase model text above is a placeholder, not a real model. In OpenRouter's Models catalogue, filter for free models and copy the exact ID of one supporting chat completions, JSON output and sufficient context/output. Avoid a random/free router alias: it changes model identity and makes evaluation harder. Your pasted `openai/gpt-4o` example is a paid-model example and is rejected by the default guard.

Accepted key names, in precedence order: `OPENROUTER_API_KEYS`, `OPENROUTER_API_KEY`, `OPENROUTER_KEY`; blank canonical fields fall through to the alias. Choose one name to avoid confusion. The adapter also requests no data-collection routing, supported parameters and zero input/output/request/image prices when free-only is enabled. A provider rejecting these constraints is unavailable; the application does not silently weaken them.

To test routing through OpenRouter first, deliberately edit your existing provider order, for example:

```dotenv
LLM_PROVIDER_ORDER=openrouter,groq
```

This is an example choice, not a required replacement for your existing Gemini setup. Save your previous order so you can restore it. Restart the backend. Production needs the same variables in the backend host's environment and a backend redeploy/restart; `.env` is not uploaded to hosting automatically.

`LLM_MAX_ATTEMPTS=2` permits at most two outbound calls per router invocation, across all keys/vendors. Adding five names does not make five fallbacks available. Choose the first two intentionally rather than increasing attempts automatically. Missing local configuration is distinct from provider/network failure. Images currently remain Gemini-only; these new adapters support text.

Existing daily/monthly provider calls still apply. Every outbound attempt, including an invalid response or timeout, consumes the shared budget. Never raise those limits simply because a provider advertises a larger quota.

Sources: [models API](https://openrouter.ai/docs/api/api-reference/models/get-models), [routing controls](https://openrouter.ai/blog/insights/model-routing/), [privacy](https://openrouter.ai/privacy).

## 2. Cloudflare Workers AI — use it from the current backend

Workers AI is model inference; Workers hosting and Web Analytics are separate products. You do not need to move the website or change DNS to call Workers AI.

1. Sign in to Cloudflare and open Workers AI (dashboard labels may be under Compute & AI).
2. Select **Use REST API**.
3. Select **Create a Workers AI API Token**, inspect the prefilled permissions and scope it to the intended account. Do not use a Global API Key or a token with DNS/account administration permissions.
4. Copy the Account ID and token privately.
5. Start on Workers Free if your aim is a bounded free experiment. The documented daily inference allocation is not an unlimited service. Paid-plan inference can incur overage; a local call ceiling is not a currency cap.
6. Put these variables only in ignored `backend/.env`, then in backend hosting when ready:

```dotenv
CLOUDFLARE_ACCOUNT_ID=YOUR_32_CHARACTER_ACCOUNT_ID
CLOUDFLARE_API_TOKEN=YOUR_PRIVATE_WORKERS_AI_TOKEN
CLOUDFLARE_AI_MODEL=@cf/meta/llama-3.1-8b-instruct
```

The default is a documented JSON-mode example, not a claim that this smaller model is adequate for final exam papers or automated safety decisions. Evaluate larger JSON-capable models if available under your intended plan, after checking context and output limits. Changing providers must not relax content validators.

7. To evaluate this provider first, set an explicit order such as `LLM_PROVIDER_ORDER=cloudflare,groq`. Keep a copy of the previous value. Restart the backend.
8. Generate one short, non-sensitive practice paper using the existing authenticated UI. This is a real outbound call and consumes the existing allowance. Inspect the saved provider and private `llm.attempt`/`llm.usage` logs, and review answers manually. Do not start with student answers or images.
9. Test a missing/invalid token in an isolated environment: failure must remain an error/pending result, never mock success. The repository tests simulate transport rather than contacting a vendor.

The adapter calls `https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/run/{model}` using the existing HTTP client. JSON-object/text responses pass the same parsing and workload validation as other providers. It never sends account IDs or private credentials to the browser or provider-status output.

Sources: [REST setup](https://developers.cloudflare.com/workers-ai/get-started/rest-api/), [JSON mode and supported models](https://developers.cloudflare.com/workers-ai/features/json-mode/), [pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/).

## 3. Better Stack — exact switches before installing the tag

Your supplied snippet is a browser instrumentation tag, not an uptime monitor or server log drain. Its application token is intended for browser use, but the API keys for other Better Stack products are separate secrets.

On 28 October you confirmed these settings were completed. The tag is now installed behind renewed optional consent. Retain these settings; use this checklist if the application is recreated:

1. Open Better Stack → **Applications** → your application → **Configure application** → **Frontend**.
2. Under **What should we collect?**, set these to **OFF**:
   - Record session replays.
   - Collect browser fingerprint.
   - Auto-capture anonymous user events.
   - Auto-capture identified user events.
   - Collect console.logs.
   - Record JS heap memory.
3. For this frontend-error integration, also keep **Record website analytics OFF**; use Cloudflare for traffic measurement rather than duplicate collection.
4. Leave **Collect frontend errors ON** and optionally **Record web vitals ON**, then review whether error messages/stack URLs can contain private information. The implemented integration scrubs error payloads and excludes private workflows before starting the tag. Masking HTML alone does not scrub exception text or network URLs.
5. Check sampling, shortest practical retention and team access. Do not call `betterstack('user', ...)` with student identity.
6. Save the configuration. The tag is generated remotely from these settings, so changing them can affect already deployed tags without a redeploy.
7. The supplied bootstrap is appended to `document.head` after optional consent. It disables automatic pageviews and scrubs browser errors to generic type/message and public static-asset stack locations. No user-identification calls are made. Verify outgoing requests on a public page in a regular browser after deployment. The remote tag can still use `_bs` session/anonymous cookies spanning subdomains, as disclosed in the cookie notice.

You can use Better Stack for uptime immediately instead. Choose it or UptimeRobot for alerts, rather than maintaining duplicate alert systems. Confirm that your account plan permits your intended usage.

The official tag documentation says all collection features start enabled and the session cookie can span subdomains. A separate Study hostname therefore does not by itself isolate tracking. Do not install a second standalone Sentry browser SDK alongside the Better Stack tag.

Sources: [collection switches](https://betterstack.com/docs/errors/js-tag/configure/), [installation and SDK interaction](https://betterstack.com/docs/errors/js-tag/install/).

## 4. UptimeRobot — account created, now add monitors

After deploying the new web route:

1. Open **Add new monitor** → **HTTP(s)**.
2. Friendly name: `Paper Shapers web liveness`.
3. URL: `https://papershapers.in/api/health`.
4. Use the free-plan interval offered (currently five minutes), GET, and expect HTTP 200. This route does not query Neon or call an AI provider.
5. Choose your verified operator email as the alert contact; use the dashboard's test-alert function and check delivery/spam.
6. If desired, add equivalent liveness monitors for the Study and marketplace hostnames to detect domain/TLS configuration failures. They reach the same app and do not prove portal flows work.
7. A paid/always-on backend can be monitored at `https://YOUR_BACKEND_HOST/live`. Do not configure frequent requests to a sleeping free backend to bypass its idle behaviour. A backend `/live` check proves only process reachability, not worker progress or provider readiness.
8. Keep the existing backend `/health` for deliberate operator checks. It initializes/checks dependencies and returns configuration information; do not use it as the routine five-minute public monitor.
9. Create an optional public status page containing only public service names. Do not publish backend credentials, query strings or internal health payloads.

Use staging to deliberately stop a service and verify a real incident and recovery. A test notification checks email delivery; it does not prove failure detection. Never point uptime monitors at generation, feedback, login or reservation mutation endpoints.

Source: [current free-plan/commercial policy](https://help.uptimerobot.com/en/articles/11604710-who-should-use-uptimerobot-s-free-plan).

## 5. Google Search Console — verify all three portals

1. Sign in to Search Console with the Google account that should own site reporting.
2. Select **Add property** → **Domain**, enter `papershapers.in` (no protocol/path).
3. Copy the provided `google-site-verification=...` TXT value.
4. At the current authoritative DNS provider, add a TXT record at the root (`@` or blank, depending on that provider). Keep existing Vercel, mail, SPF, DKIM, DMARC and OAuth-related records. You do not need to move nameservers to Cloudflare.
5. Wait for propagation and click **Verify**. Keep the verification TXT afterwards.
6. Optional: add URL-prefix properties for `https://papershapers.in/`, `https://study.papershapers.in/` and `https://marketplace.papershapers.in/` to make each host's reports easier to inspect.
7. Open each host's `/robots.txt`. Confirm it advertises the expected sitemap. The intended production files are:

| Host | Sitemap |
| --- | --- |
| `papershapers.in` | `https://papershapers.in/sitemaps/home.xml` |
| `study.papershapers.in` | `https://study.papershapers.in/sitemaps/study.xml` |
| `marketplace.papershapers.in` | `https://marketplace.papershapers.in/sitemaps/nearby.xml` |

8. Submit each sitemap in the matching property's **Sitemaps** report. Open each URL first: it should return XML and only its own canonical public URLs.
9. In **URL inspection**, inspect a landing page and a real curriculum/public-content page. Compare Google's selected canonical with your expected URL. Request indexing only for valid public pages; do not submit accounts, private papers, rooms, pending notices or dummy previews.
10. Review indexing, clicks, impressions and queries weekly. No traffic/data initially is normal. Sitemap submission is not an indexing or ranking guarantee.

The code already implements canonicals, sitemaps and metadata. Avoid installing an unrelated SEO package or adding thousands of generated pages just to fill these reports.

Source: [property types and DNS verification](https://support.google.com/webmasters/answer/34592?hl=en). See also [the existing SEO runbook](SEO_IMPLEMENTATION.md).

## 6. Bing Webmaster Tools

1. Sign in to Bing Webmaster Tools.
2. Choose **Import from Google Search Console** after Google verification if that option is available. Authorize access only to the intended properties. Alternatively add each host and use Bing's offered DNS verification.
3. Confirm all three actual hosts appear. Importing the umbrella does not prove every subdomain is configured correctly.
4. Open **Sitemaps**, add the same per-host sitemap URLs above and inspect processing results.
5. Use URL inspection on a few real public pages. Review crawl errors and canonical issues before requesting more indexing.
6. IndexNow can be considered later for approved notice publication, withdrawal and expiry. It is not necessary for initial setup; never send private/pending notice URLs. No IndexNow integration was added here.

Source: [Bing sitemaps](https://www2.bing.com/webmasters/help/sitemaps-3b5cf6ed).

## 7. Cloudflare Web Analytics — measure public traffic

This is a different token and product from Workers AI. It does not require a DNS migration.

1. Open Cloudflare → **Web Analytics** → **Add a site** (the dashboard may group this under Analytics & Logs).
2. Add the production hostname. Repeat for the other portal hosts if using separate per-host sites.
3. Choose **manual JavaScript installation**. Do not enable automatic Cloudflare beacon injection as well: it can double-count and bypass this application's opt-in/path restrictions.
4. From the provided snippet, copy only the public `data-cf-beacon` **token**. Do not paste the entire script into the layout.
5. Your supplied Home beacon is now the public code default and is set locally. `NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN` can override it. Rebuild/redeploy the web to activate the code. It is a public beacon token, not a secret. `NEXT_PUBLIC_BETTERSTACK_TOKEN` can override the supplied Better Stack application token; `NEXT_PUBLIC_BETTERSTACK_ENABLED=false` disables Better Stack, and `NEXT_PUBLIC_MONITORING_ENABLED=false` disables both integrations after redeploy.
6. If the dashboard issues separate tokens per host, also set `NEXT_PUBLIC_CLOUDFLARE_STUDY_TOKEN` and `NEXT_PUBLIC_CLOUDFLARE_NEARBY_TOKEN`. The loader selects by route. The main token is used for core Home; portal tokens must be configured explicitly to measure their landing pages.
7. Open a private/incognito browser window on the homepage. The default sends no beacon. Choose **Allow optional analytics** to opt in; accepting the separate terms does not opt in.
8. In browser Network tools, look for `beacon.min.js` and Cloudflare collection requests only after opt-in on an eligible page. Try **Continue without analytics** and confirm no script is loaded in a fresh document. Global Privacy Control/Do Not Track also suppress loading.
9. Open **Privacy choices** at the page bottom to withdraw. Withdrawal saves the choice and reloads the document to end the running beacon.
10. Confirm real data arrives in the dashboard. This code does not claim the account was configured or events were delivered.

Scope is intentionally small: `/`, `/papershapers`, `/papershapers/how-it-works`, `/papershapers/study-guide`, `/noticeboard`, `/noticeboard/guides`, with no query string. Search results, resource IDs, private work, accounts, forms and dashboards do not start the beacon. Automatic SPA tracking is off. Leaving an instrumented route ends that document through a reload so a long-lived beacon does not follow the user into a private flow. This can add a reload to navigation after opt-in. Development and Vercel Preview do not load the tag. Browser preference lasts 180 days per origin and is not a shared cross-portal identity.

These counts cover opted-in eligible visits, not all users, exact unique humans, or student learning progress. Ad blockers and privacy choices can reduce counts. Existing first-party coarse request logs remain available for operations. No replay/heatmaps are collected.

Sources: [overview](https://developers.cloudflare.com/web-analytics/about/), [SPA tracking controls](https://developers.cloudflare.com/web-analytics/get-started/web-analytics-spa/).

## 8. Clarity, Gemini and proof-of-concept use

Helping students and having little traffic are valid product motivations. They do not change the provider's published eligibility conditions. Microsoft's FAQ says Clarity should not be used on websites/apps targeting under-18s. Google's Gemini API terms restrict applications directed towards or likely accessed by under-18s. A homepage terms button, warning, payment upgrade or self-declared age does not itself amend those conditions.

Clarity is therefore not installed in Study by this change. Use the aggregate measurement above for traffic. Existing Gemini configuration is retained; this work does not certify its suitability for an unrestricted student rollout. For an adult-only internal experiment use non-sensitive test data, and resolve the intended deployment with the provider before treating acceptance as permission. Provider/data rights remain distinct from the user's acknowledgement.

Sources checked 24 October 2026: [Clarity FAQ](https://learn.microsoft.com/en-us/clarity/faq/), [Gemini API terms](https://ai.google.dev/gemini-api/terms).

## Deployment and acceptance

1. Revoke/replace the exposed key; choose one candidate adapter/model privately.
2. Deploy backend code/settings first. Verify `/live`, status configuration and a representative job without raising budgets.
3. Configure Web Analytics tokens if desired, then deploy the web. No database migration is required.
4. Verify terms and analytics remain separate; refusal must leave browsing/Study usable. Verify private routes in a fresh document have no analytics requests, and withdrawal stops future collection.
5. Configure external monitoring, verify alert delivery, then verify Google/Bing ownership and sitemap processing.
6. Keep Better Stack's confirmed collection settings off; verify real ingestion after deployment. Account creation and simulated transport do not prove frontend delivery.

At the unchanged defaults, 100 calls/month can support at most about 20 fresh full chapter papers (five calls each), or five board mocks (at least twenty each), before retries, feedback and moderation. These are theoretical workload calculations, not measured traffic or guaranteed capacity. Workload-specific budget allocation, distributed rate limiting, automated deletion and a reviewed reusable-content catalogue remain separate future work. One backend process remains the pilot deployment assumption.

## Local verification evidence

- Production build and `npm test`: passed, 70 frontend tests.
- `npm run backend:test`: passed, 89 tests with mocked provider transport; no real provider request.
- `npm run lint`: zero errors, nine existing warnings.
- `npm run test:e2e:marketplace`: 45 checks passed against disposable PGlite and stubbed moderation. The outdated robots assertion was aligned with the current crawlable/noindex policy.
- `npm run audit:deployment`: 77 local traces, no reported packaging problems. This is not a measurement of hosted Linux memory or bundle size.
- `npm audit --omit=dev`: zero reported vulnerabilities after the 16.4.3 patch.
- Headless Chrome checked 390/768/1440-pixel layouts with no horizontal overflow. Stubbed Cloudflare and Better Stack scripts verified separate terms/measurement decisions, explicit opt-in, both tags in the document head, bootstrap configuration before init, scrubbed browser errors, withdrawal, client navigation teardown, query/auth exclusion, GPC, blocked-storage failure and renewed acceptance after old Cloudflare-only consent. Screenshots were inspected locally. These checks do not establish real Cloudflare delivery, provider suitability, live moderation accuracy or hosted account setup.

The local preview was stopped after verification. Production acceptance and external account actions remain the operator steps above.
