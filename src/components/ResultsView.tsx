"use client";

import { useState } from "react";
import {
  ArrowRight,
  Bell,
  Check,
  Copy,
  FlaskConical,
  Mail,
  ShieldCheck,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import { TASK_TYPE_LABELS } from "@/lib/models";
import type { OptimizationReport } from "@/lib/types";

interface ResultsViewProps {
  reportId: string;
  report: OptimizationReport;
  isPublicSharePage?: boolean;
}

function fmtUsd(value: number): string {
  if (value >= 100) {
    return `$${Math.round(value).toLocaleString("en-US")}`;
  }
  return `$${value.toFixed(2)}`;
}

export function ResultsView({
  reportId,
  report,
  isPublicSharePage = false,
}: ResultsViewProps) {
  const [copied, setCopied] = useState(false);
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState<
    "under_500" | "500_2500" | "2500_10000" | "10000_plus" | ""
  >("");
  const [submitting, setSubmitting] = useState(false);
  const [leadStatus, setLeadStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [spotLineIdx, setSpotLineIdx] = useState(0);
  const [spotPrompt, setSpotPrompt] = useState("");
  const [spotLoading, setSpotLoading] = useState(false);
  const [spotError, setSpotError] = useState<string | null>(null);
  const [spotResult, setSpotResult] = useState<{
    current: { text: string; latencyMs: number; note?: string };
    recommended: { text: string; latencyMs: number; note?: string };
  } | null>(null);

  async function handleSpotCheck(e: React.FormEvent) {
    e.preventDefault();
    const targetLine = report.lines[spotLineIdx];
    if (!targetLine || spotPrompt.trim().length < 5) return;
    setSpotLoading(true);
    setSpotError(null);
    setSpotResult(null);

    try {
      const res = await fetch("/api/spot-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: spotPrompt,
          currentModelId: targetLine.currentModel.id,
          recommendedModelId: targetLine.recommendedModel.id,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        current?: { text: string; latencyMs: number; note?: string };
        recommended?: { text: string; latencyMs: number; note?: string };
      };
      if (!data.ok || !data.current || !data.recommended) {
        setSpotError(data.error || "Spot-check unavailable.");
      } else {
        setSpotResult({ current: data.current, recommended: data.recommended });
      }
    } catch {
      setSpotError("Network error running spot-check.");
    } finally {
      setSpotLoading(false);
    }
  }

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/r/${reportId}`
      : `/r/${reportId}`;

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard fallback ignored
    }
  }

  async function handleLeadSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setLeadStatus(null);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId,
          email,
          companyName,
          role,
          monthlySpendBand,
          alertOnly: report.tierRecommendation === "already_efficient",
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        emailSent?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setLeadStatus({
          type: "error",
          message: data.error || "Could not save report. Please try again.",
        });
      } else {
        setLeadStatus({
          type: "success",
          message: data.emailSent
            ? "Saved! Check your inbox for your permanent report link."
            : "Saved! Your report link is ready to share above.",
        });
      }
    } catch {
      setLeadStatus({
        type: "error",
        message: "Network error while saving your report.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  const leverItems = [
    {
      label: "Model Downgrade",
      value: report.levers.downgrade,
      color: "bg-teal-400",
      desc: "Cheapest model meeting your task quality tier",
    },
    {
      label: "Prompt Caching",
      value: report.levers.caching,
      color: "bg-cyan-400",
      desc: "Provider cache read rates on repeated prefix",
    },
    {
      label: "24h Batch Pricing",
      value: report.levers.batch,
      color: "bg-sky-400",
      desc: "Batch API discounts on async traffic",
    },
    {
      label: "Smart Routing",
      value: report.levers.routing,
      color: "bg-indigo-400",
      desc: "Easy-request split to small models",
    },
    {
      label: "Meterline 20% Committed",
      value: report.levers.committedCapacity,
      color: "bg-emerald-400",
      desc: "Flat 20% committed-capacity discount",
    },
  ];

  const maxLeverValue = Math.max(1, ...leverItems.map((l) => l.value));

  return (
    <section
      aria-label="Optimization Results"
      className="space-y-8"
    >
      {/* Share Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <ShieldCheck className="h-4 w-4 text-teal-400 shrink-0" aria-hidden="true" />
          <span>
            {isPublicSharePage
              ? "Public report view (email and company details stripped)."
              : "Your report is ready with a public shareable link."}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-100 hover:bg-slate-700 transition"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-teal-400" aria-hidden="true" />
              Copied link
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 text-slate-300" aria-hidden="true" />
              Copy share link
            </>
          )}
        </button>
      </div>

      {/* Headline Numbers */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
          <p className="text-sm font-medium text-slate-400">Current Monthly Spend</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-100 tabular-nums sm:text-4xl">
            {fmtUsd(report.currentMonthlySpend)}
            <span className="text-base font-normal text-slate-400">/mo</span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
          <p className="text-sm font-medium text-slate-400">Optimized Monthly Spend</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-teal-300 tabular-nums sm:text-4xl">
            {fmtUsd(report.optimizedMonthlySpend)}
            <span className="text-base font-normal text-slate-400">/mo</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {fmtUsd(report.optimizedBeforeMeterline)}/mo before Meterline 20% discount
          </p>
        </div>

        <div className="rounded-2xl border border-teal-500/40 bg-teal-950/30 p-6">
          <p className="text-sm font-medium text-teal-300 flex items-center gap-1.5">
            <TrendingDown className="h-4 w-4" aria-hidden="true" />
            Potential Annual Savings
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-teal-200 tabular-nums sm:text-4xl">
            {fmtUsd(report.annualSavings)}
            <span className="text-base font-normal text-teal-300/80">/yr</span>
          </p>
          <p className="mt-1 text-xs text-teal-300/90 tabular-nums">
            {fmtUsd(report.monthlySavings)}/mo ({Math.round(report.savingsPercent)}% reduction)
          </p>
        </div>
      </div>

      {/* Honest Conditional Callout */}
      {report.tierRecommendation === "high_savings" && (
        <div className="rounded-2xl border border-teal-500/40 bg-gradient-to-r from-teal-950/60 to-slate-900 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/20 px-2.5 py-0.5 text-xs font-semibold text-teal-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                High-Savings Workload (&gt;$1,000/mo)
              </span>
              <h3 className="mt-2 text-lg font-semibold text-white">
                Capture {fmtUsd(report.levers.committedCapacity)}/mo more with Meterline
              </h3>
              <p className="mt-1 text-sm text-slate-300">
                At your volume, Meterline&apos;s committed-capacity gateway locks in a flat 20%
                discount on top of model routing and caching—with a single OpenAI-compatible endpoint.
              </p>
            </div>
            <a
              href="#save-report"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-teal-300 transition"
            >
              Book a Meterline Call
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}

      {report.tierRecommendation === "already_efficient" && (
        <div className="rounded-2xl border border-slate-700 bg-slate-900/90 p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-100">
                Your stack is already lean (under $50/mo in savings)
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                We won&apos;t invent fake savings. Your current model choices and volume are already
                well-priced—sign up below and we&apos;ll notify you when providers drop prices for your stack.
              </p>
            </div>
            <a
              href="#save-report"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-100 hover:bg-slate-700 transition"
            >
              <Bell className="h-4 w-4 text-teal-400" aria-hidden="true" />
              Price-drop alerts
            </a>
          </div>
        </div>
      )}

      {/* Lever Contribution Chart */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-white">
            Savings by Optimization Lever (Non-Overlapping)
          </h2>
          <p className="text-xs text-slate-400">
            Applied sequentially: Downgrade → Caching → Batch → Routing → Meterline 20%
          </p>
        </div>

        <div className="mt-5 space-y-4">
          {leverItems.map((item) => {
            const pct = Math.min(100, (item.value / maxLeverValue) * 100);
            return (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <div>
                    <span className="font-medium text-slate-200">{item.label}</span>
                    <span className="ml-2 hidden text-xs text-slate-400 sm:inline">
                      {item.desc}
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-slate-100 tabular-nums">
                    {fmtUsd(item.value)}/mo
                  </span>
                </div>
                <div
                  className="h-3 w-full overflow-hidden rounded-full bg-slate-800"
                  role="progressbar"
                  aria-label={`${item.label} monthly savings`}
                  aria-valuenow={Math.round(item.value)}
                  aria-valuemin={0}
                  aria-valuemax={Math.round(maxLeverValue)}
                >
                  <div
                    className={`h-full rounded-full ${item.color} transition-all`}
                    style={{ width: `${item.value > 0 ? Math.max(2, pct) : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-Line Breakdown */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Workload Line Breakdown</h2>
        {report.lines.map((lineRes) => (
          <article
            key={lineRes.line.id}
            className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-white">
                    {lineRes.line.name}
                  </h3>
                  <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                    {TASK_TYPE_LABELS[lineRes.line.taskType]}
                  </span>
                  <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs text-slate-400">
                    {lineRes.line.requestsPerMonth.toLocaleString("en-US")} req/mo
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-300">{lineRes.reason}</p>
                {lineRes.routingAssumedSplit > 0 && (
                  <p className="mt-1 text-xs text-slate-400">
                    Routing assumes {Math.round(lineRes.routingAssumedSplit * 100)}% of{" "}
                    {TASK_TYPE_LABELS[lineRes.line.taskType].toLowerCase()} requests are simple
                    enough for a small model.
                  </p>
                )}
              </div>

              <div className="text-right">
                <p className="text-xs text-slate-400">
                  {lineRes.currentModel.name} ({fmtUsd(lineRes.currentMonthlyCost)}/mo) →{" "}
                  <span className="text-teal-300 font-medium">
                    {lineRes.recommendedModel.name}
                  </span>
                </p>
                <p className="mt-1 text-xl font-bold text-teal-300 tabular-nums">
                  Save {fmtUsd(lineRes.totalMonthlySavings)}/mo
                </p>
              </div>
            </div>

            {/* Top 3 Model Options */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                    <th className="py-2 pr-4 font-medium">Top Model Options</th>
                    <th className="py-2 pr-4 font-medium">Base Cost</th>
                    <th className="py-2 pr-4 font-medium">Quality Tier</th>
                    <th className="py-2 font-medium">Trade-off</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {lineRes.topOptions.map((opt) => (
                    <tr key={opt.model.id}>
                      <td className="py-2.5 pr-4 font-medium text-slate-100 whitespace-nowrap">
                        {opt.model.name}{" "}
                        <span className="text-xs font-normal text-slate-400">
                          ({opt.model.providerName})
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-slate-200 tabular-nums whitespace-nowrap">
                        {fmtUsd(opt.monthlyCost)}/mo
                      </td>
                      <td className="py-2.5 pr-4 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                            opt.qualityRank === 1
                              ? "bg-teal-500/15 text-teal-300"
                              : opt.qualityRank === 2
                                ? "bg-sky-500/15 text-sky-300"
                                : "bg-slate-700 text-slate-300"
                          }`}
                        >
                          {opt.qualityRank === 1
                            ? "Tier 1 · Frontier"
                            : opt.qualityRank === 2
                              ? "Tier 2 · Strong"
                              : "Tier 3 · Lightweight"}
                        </span>
                      </td>
                      <td className="py-2.5 text-xs text-slate-400">{opt.tradeOff}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        ))}
      </div>

      {/* Live Spot-Check (Bonus: compare current vs recommended model side-by-side) */}
      {!isPublicSharePage && report.lines.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <FlaskConical className="h-5 w-5 text-teal-400" aria-hidden="true" />
                Live Spot-Check: Test a Real Prompt Side-by-Side
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Paste one sample prompt (max 600 chars) to compare your current model against the recommended model.
              </p>
            </div>
            {report.lines.length > 1 && (
              <select
                aria-label="Select workload line to spot-check"
                value={spotLineIdx}
                onChange={(e) => setSpotLineIdx(Number(e.target.value))}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100"
              >
                {report.lines.map((l, idx) => (
                  <option key={l.line.id} value={idx}>
                    {l.line.name}: {l.currentModel.name} vs {l.recommendedModel.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <form onSubmit={handleSpotCheck} className="space-y-3">
            <textarea
              rows={2}
              maxLength={600}
              value={spotPrompt}
              onChange={(e) => setSpotPrompt(e.target.value)}
              placeholder="Paste a real prompt from your app (e.g. classify this support ticket or summarize this paragraph)..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-500"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-400">
                Capped at 250 output tokens · 5 checks / 15 min ({spotPrompt.length}/600)
              </span>
              <button
                type="submit"
                disabled={spotLoading || spotPrompt.trim().length < 5}
                className="inline-flex items-center gap-2 rounded-xl border border-teal-500/40 bg-teal-500/15 px-4 py-2 text-sm font-semibold text-teal-200 hover:bg-teal-500/25 disabled:opacity-50 transition"
              >
                {spotLoading ? "Running..." : "Compare Outputs"}
              </button>
            </div>
          </form>

          {spotError && (
            <p role="status" className="text-sm text-amber-300">
              {spotError}
            </p>
          )}

          {spotResult && (
            <div className="grid gap-4 sm:grid-cols-2 pt-2">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">
                    Current: {report.lines[spotLineIdx]?.currentModel.name}
                  </span>
                  <span className="text-slate-400 tabular-nums">
                    {spotResult.current.latencyMs}ms
                  </span>
                </div>
                {spotResult.current.note && (
                  <p className="text-[11px] text-slate-400">{spotResult.current.note}</p>
                )}
                <p className="text-sm text-slate-300 whitespace-pre-wrap">
                  {spotResult.current.text}
                </p>
              </div>

              <div className="rounded-xl border border-teal-500/30 bg-teal-950/20 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-teal-300">
                    Recommended: {report.lines[spotLineIdx]?.recommendedModel.name}
                  </span>
                  <span className="text-teal-400 tabular-nums">
                    {spotResult.recommended.latencyMs}ms
                  </span>
                </div>
                {spotResult.recommended.note && (
                  <p className="text-[11px] text-teal-300/80">{spotResult.recommended.note}</p>
                )}
                <p className="text-sm text-slate-200 whitespace-pre-wrap">
                  {spotResult.recommended.text}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Lead Capture Form (shown after results) */}
      {!isPublicSharePage && (
        <div
          id="save-report"
          className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 sm:p-8"
        >
          <div className="max-w-xl">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Mail className="h-5 w-5 text-teal-400" aria-hidden="true" />
              {report.tierRecommendation === "already_efficient"
                ? "Tell me when prices drop for my stack"
                : report.tierRecommendation === "high_savings"
                  ? "Email my report & book a Meterline capacity review"
                  : "Email a copy of this report"}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Your public share link never exposes your email or company name.
            </p>
          </div>

          <form onSubmit={handleLeadSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="lead-email"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Work Email *
              </label>
              <input
                id="lead-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="lead-company"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Company (optional)
              </label>
              <input
                id="lead-company"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme AI"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="lead-role"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Role (optional)
              </label>
              <input
                id="lead-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="CTO / Staff Engineer / Founder"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="lead-spend-band"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Monthly LLM Spend Band (optional)
              </label>
              <select
                id="lead-spend-band"
                value={monthlySpendBand}
                onChange={(e) =>
                  setMonthlySpendBand(
                    e.target.value as typeof monthlySpendBand
                  )
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100"
              >
                <option value="">Select a range</option>
                <option value="under_500">Under $500 / mo</option>
                <option value="500_2500">$500 – $2,500 / mo</option>
                <option value="2500_10000">$2,500 – $10,000 / mo</option>
                <option value="10000_plus">$10,000+ / mo</option>
              </select>
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center gap-4">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-teal-300 disabled:opacity-50 transition"
              >
                {submitting
                  ? "Saving..."
                  : report.tierRecommendation === "already_efficient"
                    ? "Notify me on price drops"
                    : "Email & Save Report"}
              </button>

              {leadStatus && (
                <p
                  role="status"
                  aria-live="polite"
                  className={`text-sm ${
                    leadStatus.type === "success"
                      ? "text-teal-300"
                      : "text-rose-400"
                  }`}
                >
                  {leadStatus.message}
                </p>
              )}
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
