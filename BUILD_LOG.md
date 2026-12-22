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

## Day 3 — YYYY-MM-DD
**Hours worked:** 0
**Shipped today:** [Update after Day 3 work & commit]
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** ...

## Day 4 — YYYY-MM-DD
**Hours worked:** 0
**Shipped today:** [Update after Day 4 work & commit]
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** ...

## Day 5 — YYYY-MM-DD
**Hours worked:** 0
**Shipped today:** [Update after Day 5 work & commit]
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** ...

## Day 6 — YYYY-MM-DD
**Hours worked:** 0
**Shipped today:** [Update after Day 6 work & commit]
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** ...
