# Prompts & Output Schema

AI is used **only** in `POST /api/intake` (`src/app/api/intake/route.ts`) to convert plain-English workload descriptions into structured JSON. Cost calculation and model recommendations are 100% deterministic.

## System Prompt (`src/lib/prompts.ts`)

```text
You are a structured workload parser for TokenTrim by Meterline, an LLM cost optimizer.
Your ONLY job is to convert a user's plain-English description of their LLM usage into a JSON object matching the exact schema below. Do NOT calculate prices or recommend models.

Allowed providers and modelIds (pick the closest match when the user is vague, e.g. "GPT-4" -> "gpt-4o", "Claude Sonnet" -> "claude-sonnet-5-5", "Gemini Flash" -> "gemini-2.5-flash", "Llama 70B" -> "llama-3.3-70b"):
<full list of 19 models from src/lib/models.ts>

Allowed taskType values:
"chat" | "classification_extraction" | "summarisation" | "code_generation" | "rag_qa" | "agentic_multistep"

Allowed qualityRequirement values:
"must_stay_frontier" | "good_enough" | "cheapest_that_works"

Rules:
1. Split distinct workloads into separate items in "lines" (max 10).
2. Always populate every required field. If a number (like avgInputTokens, avgOutputTokens, repeatedPrefixShare, batchableShare, or qualityRequirement) is not explicitly stated, make a realistic engineering estimate AND add that field's exact key name to "inferredFields".
3. Typical defaults when omitted:
   - chat/support: avgInputTokens 1500 (or 2500 if "long system prompt"), avgOutputTokens 350, repeatedPrefixShare 0.55 (0.7 if "long system prompt"), batchableShare 0.
   - classification/tagging/nightly job: avgInputTokens 600, avgOutputTokens 50, repeatedPrefixShare 0.3, batchableShare 0.85 if "nightly" or "batch" else 0.2.
   ...
4. Return ONLY valid JSON matching IntakeResponseSchema.
```

## Output Schema (`IntakeResponseSchema` in `src/lib/schemas.ts`)

Validated strictly with Zod before returning to the client:
- `lines[]`: `name`, `provider` (enum), `modelId` (must exist in `MODELS`), `requestsPerMonth` (1..1e9), `avgInputTokens` (1..2e6), `avgOutputTokens` (1..5e5), `taskType` (enum), `qualityRequirement` (enum), `repeatedPrefixShare` (0..1), `batchableShare` (0..1), `inferredFields` (`string[]`).
- `assumptionsSummary`: optional string (`<= 400` chars).

## Why It's Written This Way & What Didn't Work

- **Explicit model ID allowlist in the prompt:** Early versions without the exact `modelId` table returned `"gpt-4"` or `"claude-3.5-sonnet"` which failed Zod validation. Embedding the exact `MODELS` list eliminated unknown-ID rejections.
- **Forbidding price math in the prompt:** Without `"Do NOT calculate prices or recommend models"`, the LLM occasionally swapped the user's *current* model for a *cheaper* one during extraction, distorting baseline spend.
- **Mandatory `inferredFields` array:** Forces the model to self-report every estimated field so the UI can highlight them with `Inferred` badges for user review before calculation.
