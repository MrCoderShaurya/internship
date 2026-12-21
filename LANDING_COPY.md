# Landing Page Copy — TokenTrim by Meterline

## Hero
- **Headline (6 words):** Stop overpaying for frontier LLM tokens.
- **Subheadline (23 words):** Describe your LLM workload in plain English. Get an instant, non-double-counted breakdown of model downgrades, caching, batch pricing, and routing savings.
- **Primary CTA:** Calculate Cost & Savings

## Social Proof Block (Mocked for Launch Preview)
> *Note: Labeled as mocked in `src/app/page.tsx`.*
- *"We were sending 180k ticket-tagging calls a month to GPT-4o. Switching that single line to batch + small tier cut our bill by $1,400/mo."* — VP Engineering, Series A SaaS (Mocked)
- *"Finally a calculator that doesn't double-count caching on a model it already told me to replace."* — Staff ML Engineer, Seed DevTools (Mocked)

## FAQ (5 Questions)

1. **Is my data stored?**
   Your form inputs stay in your browser's `localStorage` until you click Calculate. When you generate a report, only model names, token volumes, and savings are saved to create your shareable link. Email and company name are optional and never shown on public report URLs.
2. **How accurate is this?**
   Every per-token, prompt-caching, and batch rate comes directly from official provider pricing pages (OpenAI, Anthropic, Google, Mistral, DeepSeek, and Together AI). Levers are applied sequentially so caching and batch savings are never double-counted on a replaced model.
3. **How do you decide which models can replace my current one?**
   Each model is ranked Tier 1 (Frontier), Tier 2 (Strong), or Tier 3 (Lightweight) per task type using public benchmarks and provider documentation. We only recommend models that meet your chosen quality requirement.
4. **Where is AI used in this tool?**
   Only in the optional plain-English intake box to convert your description into structured fields, which you review before calculation. All cost math and recommendations are 100% deterministic.
5. **What is Meterline's 20% committed capacity?**
   Meterline pools committed API capacity across providers and runs a routing gateway, passing a flat 20% discount off list prices to teams with recurring workloads.
