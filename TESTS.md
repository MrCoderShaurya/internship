# Automated Tests — TokenTrim by Meterline

All automated unit tests live in [`src/lib/cost-engine.test.ts`](src/lib/cost-engine.test.ts), [`src/lib/csv-import.test.ts`](src/lib/csv-import.test.ts), [`src/lib/rate-limit.test.ts`](src/lib/rate-limit.test.ts), and [`src/lib/presets.test.ts`](src/lib/presets.test.ts) and run via Vitest (`npm test`).

## How to Run

```bash
npm test
```

## Test Inventory (17 Tests)

### Cost Engine Tests (7 tests)
1. **Baseline monthly cost calculation** — Verifies `calculateBaseMonthlyCost` computes exact input/output token spend from published per-1M rates (`gpt-4o`: 40k reqs × 2k in / 400 out = $360.00).
2. **Non-double-counting invariant** — Verifies `downgradeSavings + cachingSavings + batchSavings + routingSavings + committedCapacitySavings === totalMonthlySavings` and that caching is computed on the *recommended* model rather than the replaced model.
3. **Frontier quality constraint** — Verifies `qualityRequirement: "must_stay_frontier"` never downgrades below Rank 1 models for `code_generation`.
4. **No routing on small-tier models** — Verifies `routingSavings === 0` when the recommended model is already in the `small` tier (`llama-3.1-8b`).
5. **Provider-specific batch support** — Verifies Batch API discounts apply only when `recommendedModel.batchDiscount > 0` (e.g., Anthropic/OpenAI/Gemini vs. DeepSeek).
6. **Meterline 20% committed capacity discount** — Verifies `committedCapacitySavings === 0.20 * optimizedBeforeMeterline`.
7. **Honest tier classification** — Verifies `<$50/mo` savings classifies as `already_efficient` and `>=$1,000/mo` classifies as `high_savings`.

### LLM Intake & Lead Schema Validation Tests (3 tests)
8. **Valid structured AI intake payload** — Verifies `IntakeResponseSchema` accepts a valid multi-field extraction with `inferredFields`.
9. **Rejects hallucinated model IDs & out-of-range shares** — Verifies `IntakeResponseSchema` rejects unknown `modelId` (`gpt-99-invented`) and `repeatedPrefixShare > 1`.
10. **Lead capture validation** — Verifies `LeadCaptureSchema` accepts valid email + spend band and rejects malformed email addresses.

### Usage CSV Import Tests (3 tests — `src/lib/csv-import.test.ts`)
11. **OpenAI CSV aggregation** — Verifies OpenAI usage export rows aggregate by model and compute average input/output tokens per request.
12. **Anthropic CSV cache extraction** — Verifies `cache_read_input_tokens` maps into `repeatedPrefixShare`.
13. **Empty / malformed CSV guard** — Verifies empty or header-only CSVs return `[]` cleanly.

### Abuse Protection & Spend Cap Tests (2 tests — `src/lib/rate-limit.test.ts`)
14. **Per-IP rate limiting** — Verifies sliding-window rate limits block requests after exceeding the threshold and return `retryAfterSec`.
15. **Hard $5.00/day LLM spend cap** — Verifies `canSpendLlmBudget()` blocks further LLM calls once `$5.00` daily spend is reached.

### Workload Preset Tests (2 tests — `src/lib/presets.test.ts`)
16. **Preset schema validity** — Verifies all 3 built-in presets pass `WorkloadInputArraySchema`.
17. **Savings tier coverage** — Verifies presets cover both `high_savings` (`>$1,000/mo`) and `already_efficient` (`<$50/mo`).
