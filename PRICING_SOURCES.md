# Pricing Sources

All prices in `src/lib/models.ts` are per **1 million tokens (USD)**, verified on **2026-12-21**.

## OpenAI
- `gpt-4o`: input $2.50 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-21
  - Prompt caching: read $1.25 per 1M tokens (50% off) — Batch API: 50% off input & output
- `gpt-4.1`: input $2.00 / output $8.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-21
  - Prompt caching: read $0.50 per 1M tokens (75% off) — Batch API: 50% off input & output
- `o3-mini`: input $1.10 / output $4.40 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-21
  - Prompt caching: read $0.55 per 1M tokens (50% off) — Batch API: 50% off input & output
- `gpt-4o-mini`: input $0.15 / output $0.60 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-21
  - Prompt caching: read $0.075 per 1M tokens (50% off) — Batch API: 50% off input & output

## Anthropic
- `claude-opus-5-5`: input $4.00 / output $20.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-21
  - Prompt caching: write $5.00 (5-min) / read $0.20 per 1M tokens (95% off) — Batch API: 50% off
- `claude-sonnet-5-5`: input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-21
  - Prompt caching: write $2.50 (5-min) / read $0.10 per 1M tokens (95% off) — Batch API: 50% off
- `claude-haiku-5-5`: input $0.10 / output $0.50 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-21
  - Prompt caching: write $0.125 (5-min) / read $0.01 per 1M tokens (90% off) — Batch API: 50% off

## Google (Gemini)
- `gemini-2.5-pro`: input $1.25 / output $10.00 per 1M tokens (<=200K tier) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
  - Context caching: read $0.125 per 1M tokens (90% off) — Batch API: 50% off
- `gemini-2.5-flash`: input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
  - Context caching: read $0.03 per 1M tokens (90% off) — Batch API: 50% off
- `gemini-2.5-flash-lite`: input $0.10 / output $0.40 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
  - Context caching: read $0.01 per 1M tokens (90% off) — Batch API: 50% off

## Mistral
- `mistral-large-latest`: input $1.36 / output $4.18 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-21
  - Prompt caching: 50% read discount — Batch API: 50% off
- `codestral-latest`: input $0.30 / output $0.90 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-21
  - Prompt caching: read $0.03 per 1M tokens (90% off) — Batch API: 50% off
- `mistral-small-latest`: input $0.10 / output $0.30 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-21
  - Batch API: 50% off

## DeepSeek
- `deepseek-pro`: input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
  - Automatic prefix caching: ~90% off input on cache hit
- `deepseek-chat`: input $0.30 / output $0.60 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
  - Automatic prefix caching: ~90% off input on cache hit
- `deepseek-flash`: input $0.15 / output $0.28 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
  - Automatic prefix caching: ~90% off input on cache hit

## Together AI (Hosted Open-Weight Llama)
- `llama-3.1-405b`: input $3.50 / output $3.50 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
- `llama-3.3-70b`: input $0.59 / output $0.79 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
- `llama-3.1-8b`: input $0.05 / output $0.08 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
