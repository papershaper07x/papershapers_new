# Play vertical: feasibility and decision record

Status: the static Play pilot is now integrated into the Next.js build at `/play/index.html`, with a home link and browser-only brain games. This repository change is not evidence of a production deployment; the earlier proposal and hosting discussion below are historical.

## Recommendation

A small browser-based perspective game is feasible on free static hosting. Begin with one short, authored 2D experience: a leaf travelling on the wind. The player guides its drift, observes changing surroundings and makes a few simple choices; it ends after a few minutes. This communicates the premise without promising realistic simulation. A stone, coconut, sea turtle and whale are possible later episodes, each with its own perspective and carefully researched facts. Offer a fictional, contemplative experience rather than claiming to reproduce an animal's senses.

Keep Play in a separate repository or independently built project and deployment, accessed through `https://play.papershapers.in` once configured. Link to that origin from Paper Shapers only after it is live. Avoid importing its game engine or assets into the existing Next.js application. No shared API, database, account, cookies, build pipeline or runtime is required for the pilot. Separate deployments reduce application-level blast radius, though DNS, provider accounts and the user's device/network may still be shared. Do not create a live link to an unavailable host.

## Experience and technical shape

- A static HTML/CSS/JavaScript shell and Canvas 2D are enough for a stylised first episode. Prefer small vector art, layered backgrounds, simple animation and authored text over photorealistic 3D, real-time generation, video streaming or server-side rendering.
- Load the episode and optional audio only when requested. Set provisional budgets: 500 KB compressed initial shell, 5 MB total first episode including optional audio, and aim for smooth interaction on a representative low-end phone. These are targets, not measured results. Measure memory, frame rate and real download sizes before launch; allow a low-motion/static fallback.
- Support touch, keyboard and visible instructions, captions or text equivalents, mute, pause, reduced motion and readable contrast. Never require sound. Avoid autoplay audio, flashing effects and unnecessary collection of children's information.
- All logic runs on-device. No sign-in, analytics, leaderboard, multiplayer or database for the first release. Optional progress could later use local storage with a clear reset and no promise of cross-device sync. No generative model, camera or headset is needed. If “Vision computer system” means a specific headset or platform, check its browser, input and accessibility support separately before committing to it; this proposal targets ordinary browser screens.
- Future 3D/WebGL is an optional experiment after real device testing, not a prerequisite. It increases asset, GPU, battery and compatibility costs; provide a fallback if adopted.

## Hosting and isolation

Cloudflare Pages is a candidate for a separate static project: its documentation states static asset requests are free and unlimited, subject to its service terms and platform limits. Check current quotas and suitability before launch. Vercel Hobby is restricted to personal, non-commercial use; do not assume it is suitable for this business. A subdomain uses the existing domain and normally requires no separate domain purchase, but the existing registration must remain active. Set up the subdomain in the hosting provider, follow its DNS verification and TLS instructions, and avoid changing the root or other portal records. A separate domain is optional and has its own registration and renewal costs; redirects alone do not isolate the actual application unless it is separately deployed.

Sources: [Cloudflare Pages Functions pricing](https://developers.cloudflare.com/pages/functions/pricing/), [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/), [Cloudflare custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/), [Vercel Hobby terms](https://vercel.com/docs/plans/hobby).

## Delivery gates and audit checklist

1. Write a short storyboard and interaction map for the leaf, including an ending, controls and factual boundaries. Review with a few students and teachers.
2. Build the standalone static pilot only after design review; check licences for every image, font and sound. Do not use copyrighted characters or unlicensed assets.
3. Measure cold load, compressed assets, memory and frame rate on low-end Android, iPhone and desktop; test keyboard, touch, reduced motion and screen-reader text alternatives. Confirm the episode works without an account or backend.
4. Deploy to a preview URL; test DNS/TLS and security headers before public launch. Monitor availability and free-tier usage with privacy-respecting, minimal telemetry only if needed. Verify that Study and Nearby still work if Play is unavailable.
5. Add an ordinary external link to the live Play origin after acceptance. Document owner, rollback and a way to disable the link. Reassess terms, privacy and child-safety obligations before adding accounts, tracking, social features or monetisation.

Open decisions: visual style, language, age range, target devices (including any headset), narrative tone, and whether optional local progress is desirable. Revisit after a measured pilot; hosting costs and performance cannot be guaranteed before assets, audience and traffic are known.

## Integrating Play alongside current work

**One public URL is the integration contract.** Home already offers Study and Nearby through the portal switcher in `app/components/SiteChrome.tsx`, using destinations from `lib/portals.ts`. Once the standalone pilot is ready, add Play there as an optional external destination. Keep episode previews, artwork and download requests on the Play origin. Put a plain Paper Shapers home link on Play. Leave the existing dashboard helper scoped to the two products with accounts.

**A player can leave and come back.** Offer “Open Play in a new tab” so a student can keep their worksheet or a Nearby organiser can keep an unfinished brief. The existing Study attempt draft records a deadline, and the Nearby promotion preview lives in page memory. Opening another tab must never imply that a timed paper has paused or that an unfinished form has been saved. Keep the pilot entry on Home and out of timed assessments. On hiding Play, pause its scene clock, drawing loop and sound. On return, show the same scene with a Resume control. Save just the latest scene checkpoint on the Play origin so a phone that discards the tab can recover. If storage is unavailable, allow an immediate replay.

**Give the leaf one expressive control.** A player begins caught on a branch. A loose thread on a washing line reveals the next gust. Turning the leaf edge-on slips below the line into a courtyard. Turning it broadside catches the gust and carries it above the roof. Both paths end with the player settling somewhere they chose. Use the leaf's curl, the direction of the thread and the changing sound of the street to make the choice legible. Keyboard and touch should produce the same two outcomes. For reduced motion offer the same choices across still illustrations. During a student walkthrough, ask what made them land where they did. Their explanation and whether they willingly replay the other route tell us more about this episode than a polished title screen.

**People can contribute and release independently.** The episode author owns the storyboard, wind cues and endings. A developer can prototype the two paths with placeholder art while an illustrator works against agreed scene dimensions, layer names and the existing download budget. Review both paths together on a Play preview URL. Give Play its own repository, static deployment, credentials and previous-release rollback. The existing Vercel project runs the Next build and deployment audit together. A new episode should trigger only the Play build. The Home maintainer owns the initial link and can remove it independently. Before attaching the subdomain, check deployed session-cookie scope to confirm Play receives no Study or Nearby session credentials.

**Acceptance rehearsal.** Start an unfinished Nearby brief, open Play from Home in a separate tab, complete one path and return to the brief. Switch away from Play mid-gust for 30 seconds and confirm that sound stops and the leaf resumes in place. Repeat on a phone after a discarded tab, checking recovery at the latest scene checkpoint. On a representative low-end phone target at least 30 frames per second during the gust and record the actual device and transfer size. Block the Play host and open Study and Nearby with a clean network log. Both must work with zero requests to Play before the visitor follows its link. Publish and roll back a preview episode while the main deployment stays on the same revision. These are proposed acceptance checks for a future pilot.

Play now has a standalone static leaf story in `play/`. See its README for local use and deployment. This is a pilot and has not been deployed or linked from Home.

The leaf pilot now uses a continuous illustrated scene with changing wind, keyboard and touch tilt, pause, camera modes and fullscreen. The 2D leaf view is a stylised approximation of POV. Device and user testing remain open.

The leaf pilot now attempts an independent Three.js scene loaded from a pinned CDN, with a 2D fallback. Scenes and controls require browser and device verification before launch. Other perspectives remain concepts pending agreement.

The Photograph is an initial one-minute, low-poly horror prototype at `play/frame/`. It offers a fixed observer viewpoint, limited player look controls and a timed scene. Story events and replay variations are deliberately small pending user feedback.

The Play home now selects between the leaf, photograph and pencil. The pencil is a playful, short desk experience built around rolling toward a paper plane, rather than a study reminder.
