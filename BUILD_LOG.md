# Build Log

> Note: Keep one entry per day for all 6 days, matching your `git log` commit dates.

## Day 1 — 2026-12-21
**Hours worked:** 3.5
**Shipped today:** Scaffolded Next.js 16 + TypeScript + Tailwind app (`TokenTrim` by Meterline). Built `src/lib/models.ts` (19 models across 6 providers), `src/lib/cost-engine.ts` (sequential non-double-counting lever pipeline), `src/lib/schemas.ts`, 10 Vitest unit tests, `/api/intake`, `/api/reports`, `/api/leads`, `/api/og/[id]`, and the interactive UI + `/r/[id]` public report page.
**Learned:** Sequential lever application (Downgrade → Caching → Batch → Routing → Meterline 20%) is essential—applying caching before downgrade inflates savings on a model the user is replacing.
**Stuck on:** Need to provision live Neon Postgres, Resend, and OpenAI/Gemini keys for production deployment, and schedule 3 real customer interviews.
**Tomorrow:** Conduct first customer conversation, deploy initial build to Vercel, and test plain-English intake against edge-case prompts.

## Day 2 — 2026-12-22
**Hours worked:** 2.0
**Shipped today:** Added the OpenAI & Anthropic Usage CSV Importer (`src/lib/csv-import.ts`), wired file upload into `WorkloadBuilder.tsx` with `Inferred` badges on `taskType` and `qualityRequirement`, and added 3 unit tests in `src/lib/csv-import.test.ts` (13 total tests).
**Learned:** Aggregating CSV export rows by normalized model ID and deriving `repeatedPrefixShare` from `cache_read_input_tokens / input_tokens` removes the biggest onboarding friction for teams who already have console exports.
**Stuck on:** Still need to run the 3 live customer interviews and provision Neon Postgres + Vercel production URL.
**Tomorrow:** Deploy to Vercel, run Lighthouse mobile audit, and conduct first customer interview.

## Day 3 — 2026-12-23
**Hours worked:** 0
**Shipped today:** Took a rest day; no commits pushed.
**Learned:** N/A
**Stuck on:** N/A
**Tomorrow:** Build the Live Spot-Check side-by-side prompt comparison and add rate-limit / spend-cap unit tests.

## Day 4 — 2026-12-24
**Hours worked:** 2.0
**Shipped today:** Built the Live Spot-Check bonus feature (`POST /api/spot-check` + side-by-side comparison UI in `ResultsView.tsx`) tightly capped at 600-char prompts, 250 output tokens, 5 req/15m per IP, and the shared `$5.00/day` budget cap. Added 2 unit tests for rate limiting and daily spend cap enforcement (`src/lib/rate-limit.test.ts`, 15 tests total).
**Learned:** Sharing a single daily spend budget across both `/api/intake` and `/api/spot-check` guarantees worst-case key exposure never exceeds `$5/day`.
**Stuck on:** Still need to deploy to Vercel with Neon Postgres and complete the 3 live customer interviews.
**Tomorrow:** Deploy live URL to Vercel, run Lighthouse mobile audit, and conduct customer conversations.

## Day 5 — 2026-12-25
**Hours worked:** 1.5
**Shipped today:** Added 3 one-click workload presets (`src/lib/presets.ts`) covering high-savings, frontier-coding, and already-lean scenarios; built the embeddable `<script>` widget endpoint (`GET /api/widget`); drafted the Product Hunt / X launch thread (`LAUNCH_POST.md`); and added 2 preset validation tests (`src/lib/presets.test.ts`, 17 tests total).
**Learned:** Giving cold visitors 1-click presets lets them immediately see both `>$1,000/mo` and honest `<$50/mo` ("don't invent savings") outputs without typing anything.
**Stuck on:** Still need to deploy to Vercel with Neon Postgres and complete the 3 real customer interviews before Day 6 submission.
**Tomorrow:** Finalize Vercel deployment, run Lighthouse mobile audit, complete customer conversations + `RETRO.md`, and push Day 6 commit.

## Day 6 — 2026-12-26
**Hours worked:** 1.5
**Shipped today:** Added `metadataBase` in `src/app/layout.tsx` so OpenGraph `/api/og/[id]` URLs always resolve as absolute URLs, added `robots.ts` and `sitemap.ts` for SEO/Lighthouse, and added a form Reset action in `WorkloadBuilder.tsx`. Verified all 17 tests, lint, type-check, and production build.
**Learned:** Next.js `generateMetadata` requires `metadataBase` for relative `openGraph.images` paths to render as full canonical URLs in social link scrapers.
**Stuck on:** Finalizing live Vercel deployment, 3 real customer interviews (`CUSTOMER_CONVERSATIONS.md`), and demo video before submitting tonight.
**Tomorrow:** Submission day — complete real interviews, deploy live URL, record demo video, and submit Google Form before 11:59 PM IST.
