# Architecture — TokenTrim by Meterline

## System Diagram

```mermaid
flowchart LR
    U[Visitor Browser] -->|1. Plain English| INTAKE[POST /api/intake]
    INTAKE -->|Rate limit & $5/day cap| LLM[OpenAI / Gemini JSON Mode]
    LLM -->|Zod Schema Validation| U
    U -->|2. Review & Edit Inferred Fields| FORM[LocalStorage Workload State]
    FORM -->|3. Calculate| REP[POST /api/reports]
    REP -->|Deterministic Engine| ENGINE[src/lib/cost-engine.ts]
    ENGINE --> DB[(Neon Postgres / Local Store)]
    REP -->|Report ID + Results| U
    U -->|4. Save & Email| LEAD[POST /api/leads]
    LEAD --> DB
    LEAD --> EMAIL[Resend API]
    SHARE[GET /r/id] --> DB
    SHARE -->|PII Stripped| SSR[Next.js Server Component]
    OG[GET /api/og/id] --> DB
    OG -->|next/og ImageResponse| PNG[1200x630 PNG]
```

## Data Flow: Plain-English Input to Final Report

1. **Plain-English Intake (`POST /api/intake`)**:
   - Validates input length (`<= 1500` chars), per-IP rate limit (12 req / 15 min), and the hard `$5.00/day` LLM spend cap.
   - Calls `gpt-4o-mini` or `gemini-2.5-flash-lite` with `AbortController` (12s timeout) and structured JSON output.
   - Validates output against `IntakeResponseSchema` (Zod). Any failure, timeout, or invalid model ID returns `{ ok: false, fallback: true }` so the UI seamlessly activates the manual form.
2. **Human Review**:
   - Extracted lines populate the manual workload builder with `Inferred` badges on estimated fields (`avgInputTokens`, `repeatedPrefixShare`, etc.). No cost is calculated until the user clicks **Calculate Cost & Savings**.
   - Form state persists in `localStorage` across page reloads.
3. **Deterministic Cost Calculation (`POST /api/reports`)**:
   - Validates `WorkloadInputArraySchema` and runs `optimizeWorkload(lines)`.
   - Persists `{ id, lines, report }` and returns the report.
4. **Lead Capture (`POST /api/leads`) & Public Sharing (`/r/[id]`)**:
   - Lead capture is requested *only after* results are visible.
   - `/r/[id]` fetches only `{ id, createdAt, lines, report }`—never `email` or `companyName`—and serves a dynamic 1200x630 Open Graph PNG via `/api/og/[id]`.

## Why This Stack

- **Next.js App Router + TypeScript:** Single codebase for fast SSR public report pages (`/r/[id]`), dynamic `next/og` image generation, and serverless API routes without CORS overhead.
- **Tailwind CSS (no heavy UI/charting libraries):** Keeps client JS minimal so mobile Lighthouse Performance stays >= 85 and Accessibility >= 90.
- **Neon Serverless Postgres (`@neondatabase/serverless`):** HTTP-based Postgres queries work cleanly in serverless/edge environments with zero connection-pool exhaustion.
- **Resend REST API:** Zero-dependency `fetch` call for transactional report emails.

## Bounding LLM Cost & Latency

- **Hard `$5.00/day` spend cap** in `src/lib/rate-limit.ts` blocks new `/api/intake` LLM calls once daily estimated spend hits `$5.00`, falling back to the manual form.
- **1,500-character input cap** + `max_tokens: 1200` bounds per-call token cost to `<$0.0025`.
- **12-second `AbortController` timeout** ensures hung upstream providers never stall the UI.

## What We Would Change for 10,000 Reports / Day

1. **Move rate limiting & daily spend counter to Upstash Redis:** Serverless instances don't share in-memory maps across regions/cold starts; Redis `INCR` with TTL makes the `$5/day` cap globally atomic.
2. **Cache `/api/og/[id]` at the CDN edge (`Cache-Control: public, max-age=86400, immutable`):** Reports are immutable once created, so OG images only need to be rendered once.
3. **Move email sending to a background queue (e.g. Vercel Queues / QStash):** Decouples `/api/leads` latency from Resend's API response time.
4. **Add a cron job for price-change alerts:** Re-run stored reports weekly against updated `MODELS` pricing and email opted-in users when savings delta exceeds 10%.
