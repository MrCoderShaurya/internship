"use client";

import { useState, useSyncExternalStore } from "react";
import {
  AlertCircle,
  Calculator,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { parseUsageCsvToWorkloadLines } from "@/lib/csv-import";
import { WORKLOAD_PRESETS } from "@/lib/presets";
import {
  MODELS,
  PROVIDERS,
  TASK_TYPE_LABELS,
  getModelsByProvider,
} from "@/lib/models";
import type {
  OptimizationReport,
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/types";
import { ResultsView } from "./ResultsView";

const STORAGE_KEY = "tokentrim_workload_v1";
const STORAGE_EVENT = "tokentrim-workload-updated";

function makeDefaultLine(idx = 1): WorkloadLine {
  return {
    id: `line-default-${idx}`,
    name: idx === 1 ? "Customer Support Bot" : `Workload ${idx}`,
    provider: "openai",
    modelId: "gpt-4o",
    requestsPerMonth: 40_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 400,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 0.6,
    batchableShare: 0,
    inferredFields: [],
  };
}

const DEFAULT_LINES_JSON = JSON.stringify([makeDefaultLine(1)]);

function subscribeWorkload(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getWorkloadSnapshot(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) || DEFAULT_LINES_JSON;
  } catch {
    return DEFAULT_LINES_JSON;
  }
}

function getServerWorkloadSnapshot(): string {
  return DEFAULT_LINES_JSON;
}

const EXAMPLE_DESCRIPTION =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

export function WorkloadBuilder() {
  const linesJson = useSyncExternalStore(
    subscribeWorkload,
    getWorkloadSnapshot,
    getServerWorkloadSnapshot
  );

  let lines: WorkloadLine[];
  try {
    const parsed = JSON.parse(linesJson) as WorkloadLine[];
    lines = Array.isArray(parsed) && parsed.length > 0 ? parsed : [makeDefaultLine(1)];
  } catch {
    lines = [makeDefaultLine(1)];
  }

  function setLines(updater: WorkloadLine[] | ((prev: WorkloadLine[]) => WorkloadLine[])) {
    const next = typeof updater === "function" ? updater(lines) : updater;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage quota errors
    }
  }

  const [plainText, setPlainText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiBanner, setAiBanner] = useState<{
    type: "info" | "warning";
    message: string;
  } | null>(null);
  const [needsReview, setNeedsReview] = useState(false);

  const [calcLoading, setCalcLoading] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [reportState, setReportState] = useState<{
    id: string;
    report: OptimizationReport;
  } | null>(null);

  function updateLine(id: string, patch: Partial<WorkloadLine>) {
    setLines((prev) =>
      prev.map((line) => {
        if (line.id !== id) return line;
        const next = { ...line, ...patch };
        if (patch.provider && patch.provider !== line.provider) {
          const providerModels = getModelsByProvider(patch.provider);
          if (providerModels[0]) {
            next.modelId = providerModels[0].id;
          }
        }
        // Clear inferred badge for fields the user manually edited
        if (line.inferredFields?.length) {
          const editedKeys = Object.keys(patch);
          next.inferredFields = line.inferredFields.filter(
            (f) => !editedKeys.includes(f)
          );
        }
        return next;
      })
    );
  }

  function addLine() {
    setLines((prev) => [...prev, makeDefaultLine(prev.length + 1)]);
  }

  function removeLine(id: string) {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.id !== id) : prev));
  }

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseUsageCsvToWorkloadLines(text);
      if (imported.length === 0) {
        setAiBanner({
          type: "warning",
          message:
            "Could not find recognizable model/token columns in that CSV. Expected OpenAI or Anthropic usage export headers (model, requests, input_tokens, output_tokens).",
        });
      } else {
        setLines(imported);
        setNeedsReview(true);
        setReportState(null);
        setAiBanner({
          type: "info",
          message: `Imported ${imported.length} workload line(s) from ${file.name}. Review task type and quality requirements before calculating.`,
        });
      }
    } catch {
      setAiBanner({
        type: "warning",
        message: "Failed to read the selected CSV file.",
      });
    } finally {
      e.target.value = "";
    }
  }

  async function handleExtractFromEnglish(e: React.FormEvent) {
    e.preventDefault();
    if (!plainText.trim()) return;
    setAiLoading(true);
    setAiBanner(null);
    setReportState(null);

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: plainText }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        lines?: WorkloadLine[];
        assumptionsSummary?: string | null;
        fallback?: boolean;
        reason?: string;
      };

      if (data.ok && data.lines && data.lines.length > 0) {
        setLines(data.lines);
        setNeedsReview(true);
        setAiBanner({
          type: "info",
          message:
            data.assumptionsSummary ||
            "Extracted your workload below. Review any fields marked 'Inferred' before calculating.",
        });
      } else {
        setNeedsReview(false);
        setAiBanner({
          type: "warning",
          message:
            data.reason ||
            "Could not parse with AI—please fill in or adjust the manual form below.",
        });
      }
    } catch {
      setAiBanner({
        type: "warning",
        message: "AI intake is unavailable right now. Please use the manual form below.",
      });
    } finally {
      setAiLoading(false);
    }
  }

  async function handleCalculate(e: React.FormEvent) {
    e.preventDefault();
    setCalcLoading(true);
    setCalcError(null);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines }),
      });
      const data = (await res.json()) as {
        id?: string;
        report?: OptimizationReport;
        error?: string;
      };
      if (!res.ok || !data.id || !data.report) {
        setCalcError(data.error || "Please check your workload inputs.");
      } else {
        setNeedsReview(false);
        setReportState({ id: data.id, report: data.report });
      }
    } catch {
      setCalcError("Network error while calculating your report.");
    } finally {
      setCalcLoading(false);
    }
  }

  const isInferred = (line: WorkloadLine, field: string) =>
    Boolean(line.inferredFields?.includes(field));

  return (
    <div className="space-y-10">
      {/* 0. Quick-Start Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-400 mr-1">
          Quick presets:
        </span>
        {WORKLOAD_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => {
              setLines(preset.lines);
              setNeedsReview(false);
              setReportState(null);
              setAiBanner({
                type: "info",
                message: `Loaded "${preset.label}" (${preset.summary}). Click Calculate Cost & Savings below.`,
              });
            }}
            className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-teal-500/40 hover:text-teal-200 transition"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* 1. Plain-English Intake */}
      <form
        onSubmit={handleExtractFromEnglish}
        className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="plain-english-intake"
            className="text-base font-semibold text-white flex items-center gap-2"
          >
            <Sparkles className="h-4 w-4 text-teal-400" aria-hidden="true" />
            Describe your LLM workload in plain English
          </label>
          <button
            type="button"
            onClick={() => setPlainText(EXAMPLE_DESCRIPTION)}
            className="text-xs font-medium text-teal-300 hover:text-teal-200 underline underline-offset-4"
          >
            Try example prompt
          </button>
        </div>

        <textarea
          id="plain-english-intake"
          rows={3}
          maxLength={1500}
          value={plainText}
          onChange={(e) => setPlainText(e.target.value)}
          placeholder='e.g. "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
          className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3.5 text-sm text-slate-100 placeholder:text-slate-500"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-400">
            AI only parses your description into fields below—all pricing math is 100% deterministic. ({plainText.length}/1500)
          </span>
          <button
            type="submit"
            disabled={aiLoading || plainText.trim().length < 8}
            className="inline-flex items-center gap-2 rounded-xl border border-teal-500/40 bg-teal-500/15 px-4 py-2 text-sm font-semibold text-teal-200 hover:bg-teal-500/25 disabled:opacity-50 transition"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {aiLoading ? "Extracting..." : "Auto-fill Workload"}
          </button>
        </div>

        {aiBanner && (
          <div
            role="status"
            aria-live="polite"
            className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
              aiBanner.type === "info"
                ? "border-teal-500/30 bg-teal-950/40 text-teal-200"
                : "border-amber-500/30 bg-amber-950/40 text-amber-200"
            }`}
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p>{aiBanner.message}</p>
              {needsReview && (
                <p className="mt-1 text-xs text-teal-300/90">
                  Review and adjust any fields marked <span className="font-semibold">Inferred</span> below, then click Calculate Savings.
                </p>
              )}
            </div>
          </div>
        )}
      </form>

      {/* 2. Structured Workload Lines Form */}
      <form onSubmit={handleCalculate} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-white">
            Workload Lines ({lines.length})
          </h2>
          <div className="flex items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-700 transition">
              <Upload className="h-4 w-4 text-teal-400" aria-hidden="true" />
              Import Usage CSV
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvUpload}
                className="sr-only"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                setLines([makeDefaultLine(1)]);
                setNeedsReview(false);
                setReportState(null);
                setAiBanner(null);
              }}
              className="rounded-lg border border-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-200 transition"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={addLine}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-700 transition"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add line
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {lines.map((line, index) => {
            const providerModels = getModelsByProvider(line.provider);
            const selectedModel =
              MODELS.find((m) => m.id === line.modelId) ?? providerModels[0];

            return (
              <fieldset
                key={line.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4"
              >
                <legend className="sr-only">Workload line {index + 1}</legend>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex-1 min-w-[200px]">
                    <label
                      htmlFor={`name-${line.id}`}
                      className="block text-xs font-medium text-slate-400 mb-1"
                    >
                      Workload Name
                    </label>
                    <input
                      id={`name-${line.id}`}
                      type="text"
                      required
                      value={line.name}
                      onChange={(e) => updateLine(line.id, { name: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                    />
                  </div>
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLine(line.id)}
                      aria-label={`Remove ${line.name}`}
                      className="mt-5 inline-flex items-center gap-1 rounded-lg border border-slate-800 px-2.5 py-2 text-xs text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {/* Provider */}
                  <div>
                    <label
                      htmlFor={`provider-${line.id}`}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1"
                    >
                      Provider
                      {isInferred(line, "provider") && <InferredBadge />}
                    </label>
                    <select
                      id={`provider-${line.id}`}
                      value={line.provider}
                      onChange={(e) =>
                        updateLine(line.id, {
                          provider: e.target.value as ProviderId,
                        })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                    >
                      {PROVIDERS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Model */}
                  <div>
                    <label
                      htmlFor={`model-${line.id}`}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1"
                    >
                      Current Model
                      {isInferred(line, "modelId") && <InferredBadge />}
                    </label>
                    <select
                      id={`model-${line.id}`}
                      value={selectedModel?.id ?? line.modelId}
                      onChange={(e) =>
                        updateLine(line.id, { modelId: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                    >
                      {providerModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} (${m.inputPer1M}/${m.outputPer1M} per 1M)
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Task Type */}
                  <div>
                    <label
                      htmlFor={`task-${line.id}`}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1"
                    >
                      Task Type
                      {isInferred(line, "taskType") && <InferredBadge />}
                    </label>
                    <select
                      id={`task-${line.id}`}
                      value={line.taskType}
                      onChange={(e) =>
                        updateLine(line.id, {
                          taskType: e.target.value as TaskType,
                        })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                    >
                      {Object.entries(TASK_TYPE_LABELS).map(([val, label]) => (
                        <option key={val} value={val}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quality Requirement */}
                  <div>
                    <label
                      htmlFor={`quality-${line.id}`}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1"
                    >
                      Quality Requirement
                      {isInferred(line, "qualityRequirement") && <InferredBadge />}
                    </label>
                    <select
                      id={`quality-${line.id}`}
                      value={line.qualityRequirement}
                      onChange={(e) =>
                        updateLine(line.id, {
                          qualityRequirement: e.target.value as QualityRequirement,
                        })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                    >
                      <option value="must_stay_frontier">Must stay frontier</option>
                      <option value="good_enough">Good enough is fine</option>
                      <option value="cheapest_that_works">Cheapest that works</option>
                    </select>
                  </div>

                  {/* Requests / Month */}
                  <div>
                    <label
                      htmlFor={`reqs-${line.id}`}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1"
                    >
                      Requests / Month
                      {isInferred(line, "requestsPerMonth") && <InferredBadge />}
                    </label>
                    <input
                      id={`reqs-${line.id}`}
                      type="number"
                      min={1}
                      required
                      value={line.requestsPerMonth}
                      onChange={(e) =>
                        updateLine(line.id, {
                          requestsPerMonth: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 tabular-nums"
                    />
                  </div>

                  {/* Avg Input Tokens */}
                  <div>
                    <label
                      htmlFor={`in-tok-${line.id}`}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1"
                    >
                      Avg Input Tokens / Req
                      {isInferred(line, "avgInputTokens") && <InferredBadge />}
                    </label>
                    <input
                      id={`in-tok-${line.id}`}
                      type="number"
                      min={1}
                      required
                      value={line.avgInputTokens}
                      onChange={(e) =>
                        updateLine(line.id, {
                          avgInputTokens: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 tabular-nums"
                    />
                  </div>

                  {/* Avg Output Tokens */}
                  <div>
                    <label
                      htmlFor={`out-tok-${line.id}`}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1"
                    >
                      Avg Output Tokens / Req
                      {isInferred(line, "avgOutputTokens") && <InferredBadge />}
                    </label>
                    <input
                      id={`out-tok-${line.id}`}
                      type="number"
                      min={1}
                      required
                      value={line.avgOutputTokens}
                      onChange={(e) =>
                        updateLine(line.id, {
                          avgOutputTokens: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 tabular-nums"
                    />
                  </div>

                  {/* Caching & Batch */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label
                        htmlFor={`prefix-${line.id}`}
                        className="flex items-center gap-1 text-xs font-medium text-slate-300 mb-1"
                      >
                        Prefix %
                        {isInferred(line, "repeatedPrefixShare") && <InferredBadge />}
                      </label>
                      <input
                        id={`prefix-${line.id}`}
                        type="number"
                        min={0}
                        max={100}
                        value={Math.round(line.repeatedPrefixShare * 100)}
                        onChange={(e) =>
                          updateLine(line.id, {
                            repeatedPrefixShare:
                              Math.min(100, Math.max(0, Number(e.target.value) || 0)) /
                              100,
                          })
                        }
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-slate-100 tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`batch-${line.id}`}
                        className="flex items-center gap-1 text-xs font-medium text-slate-300 mb-1"
                      >
                        24h Batch %
                        {isInferred(line, "batchableShare") && <InferredBadge />}
                      </label>
                      <input
                        id={`batch-${line.id}`}
                        type="number"
                        min={0}
                        max={100}
                        value={Math.round(line.batchableShare * 100)}
                        onChange={(e) =>
                          updateLine(line.id, {
                            batchableShare:
                              Math.min(100, Math.max(0, Number(e.target.value) || 0)) /
                              100,
                          })
                        }
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-slate-100 tabular-nums"
                      />
                    </div>
                  </div>
                </div>
              </fieldset>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          {calcError ? (
            <p role="alert" className="text-sm text-rose-400">
              {calcError}
            </p>
          ) : (
            <p className="text-xs text-slate-400">
              No login required. Your workload is saved locally across page reloads.
            </p>
          )}
          <button
            type="submit"
            disabled={calcLoading}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-400 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-teal-300 disabled:opacity-50 transition shadow-lg shadow-teal-500/10"
          >
            <Calculator className="h-4 w-4" aria-hidden="true" />
            {calcLoading ? "Calculating..." : "Calculate Cost & Savings"}
          </button>
        </div>
      </form>

      {/* 3. Results */}
      {reportState && (
        <div className="pt-4 border-t border-slate-800">
          <ResultsView reportId={reportState.id} report={reportState.report} />
        </div>
      )}
    </div>
  );
}

function InferredBadge() {
  return (
    <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
      Inferred
    </span>
  );
}
