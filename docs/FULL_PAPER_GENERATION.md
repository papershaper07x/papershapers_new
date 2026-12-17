# Full-paper generation — 28 October 2026

## Fresh board mocks - 17 December 2026

The current board path generates Q1-25 together and Q26-38 together, then asks for a separate solve/check verdict on every question. Payload splits, provider failures and targeted repairs all spend the same five-attempt job budget. A worker restart retains the spend counter in the queued-paper record. Practice retains its earlier limits. The sections below record the older pipeline.

A successful paper stays in its owner's library. A subsequent new job writes fresh questions and can use the previous edition's question stems to vary the assessment. Only the same job or an explicitly retried failed brief restores board checkpoints, scoped to owner, sources, profile and personal credential context.

With real providers, a fresh local SQLite ledger, empty cache, and mock fallback disabled, Gemini 3.1 Flash-Lite completed Class 10 in 195 seconds and Class 12 in 61 seconds. Both used three outbound calls and saved 38 verified questions for 80 marks. A follow-up Class 10 request took 43 seconds including one repair (four calls); the owner readback contained all 38 questions and another owner could not read it. Model verification is distinct from educator review.

Set board-only settings on the API host: `BOARD_LLM_TIMEOUT_SECONDS=180`, `BOARD_GEMINI_MODEL=gemini-3.1-flash-lite` and, when using NVIDIA, `BOARD_NVIDIA_MODEL=nvidia/nemotron-3.5-lightning-30b-a3b`. Model overrides select a model only for an already enabled provider. Empty overrides inherit its ordinary model. Pilot eligibility rules in STUDY_PERSONAL_GEMINI.md still apply. No database migration or new hosted service is required. Restart the backend to load settings. Hosted account quotas, cold starts and deployment are separate checks.


## Board launch checks — 28 November 2026

Use the Class 10 Mathematics Standard and Class 12 Mathematics links from Study. Submit one full mock per account, reload the private status URL, and confirm the study desk can open a pending job. Verify that each ready paper has 38 questions, 80 marks, 180 minutes and a complete solve/check result. Ask an educator to check actual answers and marking before promoting the board workflow. A fixture completion verifies software behavior only. Free-provider rate limits, the site's call allowance, and host cold starts still affect capacity.

The browser checks a visible status page every 10–15 seconds and backs off to 45 seconds on transient errors. Automatic checks pause after 30 minutes in that visit. A free host can idle and restart even with queued work. Returning to the status page wakes the service and recovered jobs can resume checkpointed work after the old lease expires. Turn down campaign traffic if live completion or queue wait degrades.

Local Chromium checks generated and opened both 38-question, 80-mark board profiles through the production web build, FastAPI worker and isolated PostgreSQL-compatible store. The provider was simulated. The checks covered status reload, a temporary 503, account isolation, and splitting a truncated writing batch. The free-only OpenRouter live checks did not produce a complete board paper within the verification runs. The configured Gemma model returned 429 for both classes, an alternate endpoint returned 404 under the routing constraints, and the slow model produced partial progress at most. Keep live completion of both grades and educator review as separate promotion checks.

## Problem and changes

Chapter practice and board mocks are different products. Practice adapts selected chapters to 40/80 marks (17/31 questions); the supported Class 10/12 mathematics board profiles allocate 38 questions and 80 marks across the full installed syllabus. The change preserves both contracts.

The previous practice path used five six/seven-question generation batches for a full paper. Each resent up to 24,000 characters of curriculum, and one bad slot rejected the entire response. Board mocks used ten four-question generation groups plus ten solve/check calls before repairs, without durable batch recovery. An identical browser submission could enqueue independent work. The five-slot account allowance and default 20/day, 100/month site allowance made repeated failures particularly visible.

The new `backend/app/generation.py` plans groups using approximate output cost, capped at sixteen questions and a 4,500-token estimate per group. Higher-mark, case-study and OR content has a greater estimate than objectives. This is a planning heuristic, not a tokenizer or promise of exact usage. Practice calls use an output ceiling of at most 6,144 tokens; rubric-rich board calls retain up to 8,192. Existing lower operator caps are respected in both modes.

Practice currently plans three groups for the standard full paper. Board generation uses smaller rubric-aware groups of at most twelve questions (up to six groups in the current supported profiles). Live testing led to a tighter board grouping than the initial four-group proposal, because worked solutions/OR schemes need more output than practice objectives. The verifier groups the actual board JSON by payload size rather than mirroring every generation group. Exact solve/check counts depend on response length; they are not a fixed one-call promise. Verification remains mandatory, and failed/uncertain questions cannot publish as a checked board mock.

## Request and queue flow

1. The authenticated same-origin web adapter submits the selected brief to the existing versioned backend contract.
2. An account-scoped transaction lock first checks identical queued/running briefs. A repeated active submission returns the existing ID. Different accounts and different briefs remain independent. Finished/failed work is not treated as an active duplicate.
3. Admission counts completed papers, completed feedback and active reservations. There are now ten daily account slots. Failed requests still release capacity; polling and reading saved work do not consume another slot. The web display and backend constant agree.
4. The durable worker claims one job with its existing lease. No long-running model work moves into serverless web requests.
5. Each model response is checked per question against server-owned slot metadata, marks, options, subparts, choices and diagrams. Valid questions are checkpointed immediately. Repair prompts contain only rejected/missing slots and bounded validation feedback, not the accepted batch again.
6. Practice permits two repair requests across a paper. Board work also has a bounded repair allowance, including fixes after a separate solve/check call. A truncated writing or checking batch is split into smaller groups when possible. Splits and router fallback use the same outbound budget, with a maximum of two outbound attempts per router invocation.
7. A per-paper outbound ceiling stops work at ten calls for practice or twelve for a board mock. The status page explains that retrying the same choices can reuse saved work. All workload-specific router variants share that run counter. The site ledger is reserved before each network attempt and still counts failed calls. Local exhaustion cannot spend another site reservation.
8. Only a complete locally validated paper is persisted as generated. Board papers also need all solve/check verdicts. Partial cache content never appears in the paper library as a ready paper.

## Context, verification and recovery

Practice sends context only for chapters in the pending group, sampling within a 6,500-character budget; paper-setting guidance is separately bounded. Board excerpts are similarly bounded across assigned slots instead of duplicating a full source fragment for every question. No curriculum store is deleted or converted to an external vector service.

Cache fingerprints include the effective source/guidance, practice-format version or board profile/slot/source hashes. Checkpoints contain identity-free questions and provider provenance. Board checkpoints additionally track which accepted IDs passed solve/check. Resume revalidates question structure and restores accepted work, including non-prefix questions, without exposing cached content across private account histories. Installing new curriculum still requires restarting its reader cache.

Board generation emits each worked solution once in `marking_scheme`; the server derives the legacy `answer_outline` recursively. Case-study parent schemes are assembled from their parts. The checker receives the scheme without the duplicate outline, avoiding repeated solution tokens. Local repair errors identify the failing question/alternative/subpart and expected mark total.

Board generation prioritises configured long-output providers (Gemini, then OpenRouter) ahead of smaller-throughput adapters. The verifier prefers a different configured provider order for smaller prompts, while larger prompts retain the long-context provider order and the same call budget. Another provider can still fail or fall back to the generator; a separate call is not proof of mathematical correctness. A model verdict and schema validation do not constitute educator approval. Successful provider keys are now reused instead of cycling through untested entries after every call; 401/403/404 keys are skipped until backend restart. Other key/provider fallback remains bounded. Generation accepts a top-level question array as an equivalent envelope, then applies all slot/content checks. The board checker similarly accepts an explicit check array, then requires exactly one boolean verdict for every assigned ID. Other router callers do not enable array normalization; moderation and assessment retain their object contracts. Papers retain that disclosure.

The completed generation envelope includes `generation_metrics`: actual outbound calls for this completion, planned generation groups, repair requests and (for boards) verification groups. Recovered questions are counted separately. A cached recovery reports the current completion's failed calls, rather than pretending historical generation was free work performed now.

## User-visible changes

Polling returns owner-scoped writing/checking/repairing/assembling progress, validated/checked question counts and total questions. It never returns unfinished question text. The planner shows those real counts and a progress indicator instead of an invented countdown. Work continues when the page closes while the worker remains running. After a crash, return to the status page or Study desk after the lease expires to resume recovery. Completed work remains in the private study desk.

The reader adds a question/chapter/full-length summary, section navigation and expandable chapter-mark coverage. Preparation details disclose the current completion's call count and reused work. Code, long formulas, subparts and OR choices retain their exam rendering, with improved wrapping/spacing and print exclusions for navigation and diagnostics. Generated answer outlines remain outside the question-only paper body.

## Capacity and release

- Daily account allowance: **10**, shared across successful papers, successful feedback and active work. Reset remains 00:00 UTC / 05:30 India time. Plus does not bypass it.
- Default site ledger: **100 calls/day, 1,000/month**. Existing operator overrides, zero-call pauses and provider quotas remain authoritative. The local ignored backend file was raised from the previous default 20/100; hosted settings were not changed.
- Per-invocation attempts remain two; per-paper ceilings are ten/twelve. Adding keys does not bypass organisation-level provider limits.
- Optional web burst limits retain their existing Free/Plus values. They are separate from the daily completion allowance.
- No migration or new dependency. Deploy backend code and its reviewed limits first, then the web so displayed allowances and progress match enforcement. Restart existing local backend processes to load updated code/settings.

The local OpenRouter model was still the literal `EXACT_CURRENT_MODEL_ID_ENDING_IN_:free` placeholder. It was replaced with `google/gemma-4-31b-it:free`, checked against the [live model catalog](https://openrouter.ai/api/v1/models) on 28 October 2026. This is an operator setting, not a hard-coded default; hosted environments need the same correction if applicable. Invalid placeholder IDs now fail before reserving a call. Free-only, zero-price and provider data-collection restrictions remain enabled.

Increasing application ceilings does not increase a provider's rate/token quota or guarantee monetary cost. Measure completed-paper usage and quality rather than equating provider calls with useful papers. Do not automatically remove validation to hit a call target.

## Verification boundary

The implementation is covered by deterministic tests for output-aware grouping, per-slot repair, unchanged marks/source contracts, checkpoint recovery, duplicate admission, concurrent quota enforcement, owner-only progress and per-paper/global budget interaction. Model testing uses a disposable local database, the real configured provider keys and non-personal curriculum requests. Production account records are not created or modified by that verification. Live-provider outcomes and browser/print evidence are recorded separately after each completed run; no test fixture is presented as live model output.


## Results from this change

- Real configured-provider chapter-practice run: **31 questions, 80 marks, three planned generation batches, four outbound calls including one provider fallback**. No question repairs were needed. This is a measured run, not a guarantee for every subject or provider.
- Browser inspection used that real generated paper in an isolated authenticated preview. Phone (390px), tablet (768px), and desktop (1440px) checks passed, including chapter coverage and section links. A separate explicitly stubbed job checked full-paper submission, validated-count progress and disabled duplicate submission.
- A4 print QA: seven pages, all 31 questions present, end marker on the last content page; optional privacy controls, navigation and call diagnostics excluded. Inspected first, middle and last page renders. Prose-only formatting normalization removes stray text-format TeX without rewriting math or code.
- Live board-mock debugging produced and checkpointed **all 38 structurally validated questions**. The mandatory solve/check could not complete: Gemini returned 503 and then 429, OpenRouter returned 429 after correcting its placeholder model, and the configured NVIDIA inference endpoint returned 404 (its model-list GET succeeded). Therefore this change does **not** claim a successfully checked live board paper. The draft stays unpublished and can resume its check after provider availability is restored. Deterministic assembly/repair tests pass for both supported grades.
- Final automated checks: production web build and 71 frontend tests; 96 Python backend tests; 45 marketplace integration checks; PostgreSQL wire tests for concurrency, ten-slot limits, duplicate reuse, recovery and account isolation. ESLint reports zero errors and nine pre-existing warnings.

Live debugging used multiple bounded runs against a disposable local ledger. Historical debugging calls are not the four-call practice result and must not be presented as normal board-paper cost. No production database or hosted environment was changed.
