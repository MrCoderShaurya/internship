# Model Quality Tiers

Each model in `src/lib/models.ts` is assigned a task-specific rank:
- **Tier 1 (Frontier):** Meets `"must_stay_frontier"`, `"good_enough"`, and `"cheapest_that_works"`.
- **Tier 2 (Strong):** Meets `"good_enough"` and `"cheapest_that_works"`.
- **Tier 3 (Lightweight):** Meets `"cheapest_that_works"` only.

## Benchmark & Documentation Sources

- **Chatbot Arena / LMSYS Leaderboard:** https://lmarena.ai/ (overall chat, instruction following, coding Elo)
- **LiveCodeBench / SWE-bench Verified:** https://livecodebench.github.io/ and https://www.swebench.com/ (code generation & agentic tool-use)
- **OpenAI Model Docs:** https://platform.openai.com/docs/models
- **Anthropic Model Overview:** https://docs.anthropic.com/en/docs/about-claude/models
- **Google Gemini Models:** https://ai.google.dev/gemini-api/docs/models
- **Mistral Models:** https://docs.mistral.ai/getting-started/models/models_overview/
- **DeepSeek API Docs:** https://api-docs.deepseek.com/
- **Meta Llama / Together AI:** https://docs.together.ai/docs/serverless-models

## Per-Task Placement Summary

| Model | Chat | Classification | Summarisation | Code Gen | RAG/Q&A | Agentic |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| GPT-4o / GPT-4.1 / Claude Opus 5.5 / Sonnet 5.5 / Gemini 2.5 Pro / DeepSeek Pro | 1 | 1 | 1 | 1 | 1 | 1 |
| o3-mini | 2 | 1 | 2 | 1 | 2 | 1 |
| Gemini 2.5 Flash | 2 | 1 | 1 | 2 | 1 | 2 |
| Codestral | 3 | 2 | 2 | 1 | 2 | 2 |
| Mistral Large | 1 | 1 | 1 | 2 | 1 | 2 |
| DeepSeek Chat / Llama 3.3 70B | 2 | 1 | 2 | 2 | 2 | 2–3 |
| GPT-4o mini / Claude Haiku 5.5 | 2 | 1 | 2 | 3 | 2 | 3 |
| Gemini 2.5 Flash-Lite / Mistral Small / DeepSeek Flash | 3 | 2 | 2 | 3 | 2–3 | 3 |
| Llama 3.1 8B | 3 | 2 | 3 | 3 | 3 | 3 |

## Where Judgment Was Used

1. **Classification & Extraction:** Small models (`gpt-4o-mini`, `claude-haiku-5-5`, `llama-3.3-70b`) are placed in **Tier 1** for structured classification/tagging because benchmark accuracy on constrained JSON/label schemas saturates well below frontier model sizes.
2. **Code Generation & Agentic Multi-Step:** Small 8B/lite models (`gpt-4o-mini`, `haiku`, `flash-lite`, `llama-3.1-8b`) are placed in **Tier 3** so users selecting `"must_stay_frontier"` or `"good_enough"` for coding or multi-step agents are never silently downgraded to a model that breaks tool-calling or multi-file edits.
3. **Codestral:** Ranked **Tier 1** for `code_generation` per Mistral's coding specialization docs, but **Tier 3** for general `chat`.
