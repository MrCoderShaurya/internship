# Unit Economics — TokenTrim by Meterline

## What a Converted Customer Is Worth to Meterline
Meterline sells **committed-use LLM API capacity at a 20% discount off list** and earns a spread between wholesale/committed provider commits and customer billing, plus routing gateway value.

- **Target Customer Profile (qualified via TokenTrim `>$1,000/mo` savings tier):** Average pre-optimization spend of **$6,000/month** ($72,000/yr). After TokenTrim optimizations (downgrade + caching + batch + routing), their remaining Meterline-routed spend averages **$3,000/month** ($36,000/yr).
- **Gross Margin Assumption:** Meterline buys bulk committed capacity at ~30–35% below list and sells to customers at 20% below list, yielding a **~12% net gross margin** on routed API volume (plus platform fee/routing spread).
- **Monthly Gross Profit per Customer:** `$3,000 × 12% = $360/month` (or **$4,320/year**).
- **Average Retention:** 18 months (high switching cost once integrated into production routing) → **LTV = $360 × 18 = $6,480** per converted customer.

## Customer Acquisition Cost (CAC) by Channel
| Channel | Monthly Effort / Cost | Leads / mo | Paying Customers / mo | Implied CAC |
| :--- | :---: | :---: | :---: | :---: |
| Organic (Show HN, X, Discord, SEO) | ~$1,500 (content + eng time) | 60 | 3 | **~$500** |
| Shareable `/r/[id]` Viral Loop | ~$200 (hosting/OG infra) | 25 | 1.5 | **~$133** |
| Newsletter / Teardown Partnerships | ~$800 (writer outreach/time) | 20 | 1 | **~$800** |
| **Blended** | **~$2,500/mo** | **105** | **5.5** | **~$455** |

At **$455 blended CAC** vs. **$6,480 LTV**, **LTV:CAC ≈ 14.2x** with a **~1.3-month payback period**.

## Conversion Funnel Needed to Be Profitable
- **Report generated → Email / Call booked:** **15%** (e.g., 100 reports → 15 leads, of which ~5 are `>$1,000/mo` high-savings workloads).
- **High-savings lead → Paying Meterline customer:** **33%** (5 calls → ~1.65 paying customers per 100 reports).
- **Overall Report → Paying Customer:** **~1.65%–2.0%**.
- **Break-even check:** At $0.0025 max LLM intake cost + $0.01 hosting/email per report, 100 reports cost **~$1.25** in variable infra, while 1.65 converted customers generate **$594/month** in gross profit.

## What Would Have to Be True for $1M ARR in 18 Months
- **ARR Definition:** $1M in *net Meterline gross revenue / net retained ARR* (~$83,333/month). At $360/mo gross profit per customer, that requires **~232 active paying customers** (or ~$696,000/mo in routed API GMV).
- **Math over 18 months:**
  - Need **~13 net new paying customers per month** on average (ramping from 4/mo in Q1 to 22/mo by Q6).
  - At a **2% report-to-customer conversion rate**, TokenTrim must generate **~650 completed reports/month** (~22 reports/day) on average—and **~1,100 reports/month** by month 18.
  - **Key dependencies:** (1) High-intent SEO + shareable `/r/[id]` loop drives compounding organic traffic, (2) Meterline's 1-line OpenAI-compatible SDK makes onboarding take <30 minutes, and (3) monthly churn stays under 3%.
