# Product Metrics — TokenTrim by Meterline

## North Star Metric
**Qualified High-Savings Reports Shared or Saved per Week (`>$1,000/mo` potential savings)**

Why: TokenTrim is a lead-generation asset that engineers use a few times a year—when their LLM bill spikes or before a quarterly infra review. Daily Active Users (DAU) is the wrong metric because repeat daily usage means nothing if reports don't convert into qualified pipeline. Counting completed reports with `>$1,000/mo` savings that are either **saved via email** or **shared via `/r/[id]`** measures both real user value (actionable savings) and Meterline commercial intent.

## 3 Input Metrics That Drive It
1. **Workload Completion Rate (`report_generated / landing_page_visit`):** Measures whether plain-English intake + manual form removes enough friction for cold visitors from HN/X to finish an audit. Target: **≥ 30%**.
2. **Post-Result Lead Capture Rate (`lead_submitted / report_generated`):** Measures trust in the deterministic math and honesty of the recommendations. Target: **≥ 15%** overall (**≥ 25%** on `>$1,000/mo` reports).
3. **Shareable Report Viral Coefficient (`new_visits_from_/r/_links / reports_generated`):** Measures whether engineers share `/r/[id]` in Slack/X to justify model switches to their team. Target: **≥ 0.25** (every 4 reports bring 1 new visitor).

## What I Would Instrument First
1. Server-side events in `/api/reports` (`report_generated` with `savings_band`, `line_count`, `used_ai_intake: boolean`) and `/api/leads` (`lead_submitted` with `tier_recommendation`).
2. Client-side funnel events: `intake_started`, `intake_fallback_triggered`, `share_link_copied`.
3. Referral tracking on `/r/[id]` (`public_report_viewed` + UTM/cookie attribution to `report_generated`).

## What Number Would Make Me Change Direction
If after **200+ completed reports**, **Post-Result Lead Capture Rate is `< 5%`** (especially among `>$1,000/mo` workloads), I would change direction: it signals either users don't trust the model-tier recommendations enough to act, or the jump from "calculator result" to "book a Meterline call" is too high-friction—in which case I'd pivot the CTA to a 1-click **"Test your real prompt side-by-side"** live spot-check before asking for an email.
