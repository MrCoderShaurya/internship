# TokenTrim by Meterline — LLM Cost Optimizer

TokenTrim is a free, zero-login LLM cost audit tool built for engineering leads and founders running production AI workloads. Visitors describe their workload in plain English (or enter token volumes directly) and get a deterministic, non-double-counted breakdown of savings across model downgrades, prompt caching, 24-hour batch pricing, smart routing, and Meterline's 20% committed-capacity discount—complete with a PII-stripped shareable report URL and dynamic Open Graph card.

**Live Deployed URL:** `[ADD YOUR VERCEL/PRODUCTION URL HERE]`  
**Demo Video:** `[ADD YOUR 2-MIN DEMO VIDEO LINK HERE]`

## Screenshots

- `[Screenshot 1: Plain-English Intake + Workload Builder]`
- `[Screenshot 2: Headline Savings + Lever Contribution Chart]`
- `[Screenshot 3: Shareable Public Report + OG Preview]`

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `OPENAI_API_KEY` or `GEMINI_API_KEY` | Optional | Enables plain-English AI intake. App gracefully falls back to the manual form if omitted. |
| `DATABASE_URL` | Optional | Neon/Postgres connection string. Falls back to `.data/store.json` locally if omitted. |
| `RESEND_API_KEY` | Optional | Sends transactional report links on lead capture. |
| `RESEND_FROM_EMAIL` | Optional | Sender address for Resend emails. |
| `NEXT_PUBLIC_APP_URL` | Optional | Canonical origin for report links & OG metadata. |

### 3. Run locally & test
```bash
npm run dev       # http://localhost:3000
npm test          # Run Vitest unit tests
npm run typecheck # TypeScript check
npm run lint      # ESLint check
npm run build     # Production build
```

### 4. Deploy (Vercel)
Push to GitHub, import the repo in Vercel, add `DATABASE_URL`, `OPENAI_API_KEY` (or `GEMINI_API_KEY`), `RESEND_API_KEY`, and `NEXT_PUBLIC_APP_URL`, and deploy.

## Decisions (5 Key Trade-offs)

1. **Deterministic engine in TypeScript vs. LLM-generated recommendations:** LLMs hallucinate token math and invent savings. Keeping the cost engine 100% deterministic guarantees reproducible, auditable numbers and lets us unit-test the non-double-counting invariant directly.
2. **Sequential lever ordering (Downgrade → Caching → Batch → Routing → Meterline 20%):** Applying caching before model downgrade would inflate caching savings on a model we just told the user to abandon. Sequential application ensures `sum(levers) === totalMonthlySavings`.
3. **Zero-bundle-bloat SVG/HTML charts vs. Recharts/Chart.js:** Shipping a 100KB+ charting library hurts mobile Lighthouse performance. Accessible CSS/HTML progress bars with `tabular-nums` render instantly with zero client JS overhead.
4. **Neon Postgres + local JSON fallback vs. mandatory DB setup:** Reviewers or contributors running `npm run dev` shouldn't hit a crash if `DATABASE_URL` isn't provisioned yet. The storage adapter auto-migrates Neon tables in production and falls back to `.data/store.json` locally.
5. **Strict daily $5.00 budget guard + 12 req/15m IP rate limit vs. Redis-backed distributed limiter:** For MVP launch without extra infra, an in-memory per-IP sliding window + UTC-day spend counter caps worst-case abuse while keeping latency near zero (with a documented path to Upstash Redis at scale in `ARCHITECTURE.md`).
