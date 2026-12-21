# Go-To-Market Plan — TokenTrim by Meterline

## Exact Target User
**VP of Engineering, Head of AI, or Staff/Founding Engineer at a Seed to Series B B2B SaaS company (15–120 employees)** spending **$2,000–$25,000/month** on OpenAI, Anthropic, or Gemini APIs. They have 2–5 production AI features (support chat, document extraction, internal copilot) shipped quickly on frontier models, and finance or the CEO has just started asking about gross margin.

## The Moment They Need This Tool
Their AWS/OpenAI/Anthropic invoice crosses **$3,000–$5,000/month**—or a board deck review flags that AI COGS are eating 25%+ of SaaS gross margin. That week, they search Google/HN for *"reduce OpenAI API bill"*, *"GPT-4o vs Haiku cost calculator"*, or *"LLM prompt caching savings"* and want an answer in two minutes without talking to a salesperson.

## Where They Spend Time Online
- **Hacker News** (especially "Show HN" and pricing-drop threads)
- **r/LocalLLaMA**, **r/MachineLearning**, and **Latent Space Discord**
- **Engineering newsletters:** *TLDR AI*, *Ben's Bites*, *The Pragmatic Engineer*, and *Simon Willison's Weblog*
- **X (Twitter):** AI engineering lists following model evals (e.g. LMSYS, Artificial Analysis, Simon Willison, Swyx)

## Getting the First 100 Users in 30 Days ($0 Paid Budget)
1. **Days 1–7 — "Show HN" + Founder Build-in-Public Thread:** Publish a teardown post (*"Why most LLM cost calculators double-count savings — and how we fixed it"*) with 3 real anonymized workload audits (e.g. support bot + nightly classifier) and a link to TokenTrim.
2. **Days 8–14 — Open-Source Benchmark & Pricing Repo PRs:** Submit TokenTrim as a free community calculator to awesome-llm-ops / awesome-ai-engineering lists and reply helpfully in Reddit/Discord threads where founders ask how to cut Claude/OpenAI bills.
3. **Days 15–22 — Shareable Report Growth Loop:** Every generated report has a clean `/r/[id]` link with a dynamic Open Graph savings card. Encourage users in the UI to drop their anonymized savings card into Slack `#eng-infra` or X when they find >$500/mo in waste.
4. **Days 23–30 — Guest Teardowns for Micro-Newsletters:** Offer 3 AI-focused Substack/newsletter writers a custom cost breakdown of a hypothetical 50M-token/mo RAG app they can embed or link.

## One Distribution Channel Only Meterline Could Use
**Meterline's own API Gateway Shadow-Audit:** Existing Meterline waitlist signups or free-tier gateway users can run a 1-click "Shadow Cost Audit" on their last 24 hours of anonymized request logs (token counts + model headers) to see exact dollar savings if they enable Meterline's routing + 20% committed capacity. No standalone calculator has live traffic telemetry.

## What Good Week-1 Numbers Look Like
- **350+ unique visitors** (from Show HN / X launch)
- **120+ completed workload calculations** (~34% visitor-to-calculation)
- **18+ saved reports / email captures** (~15% calculation-to-lead)
- **4+ qualified `>$1,000/mo savings` calls booked**
