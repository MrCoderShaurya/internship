import type { ProviderId, WorkloadLine } from "./types";

interface ParsedCsvRow {
  [key: string]: string;
}

function parseCsvText(csvText: string): ParsedCsvRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  const splitLine = (line: string): string[] => {
    const cells: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        cells.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  };

  const headers = splitLine(lines[0]).map((h) => h.toLowerCase());
  return lines.slice(1).map((line) => {
    const vals = splitLine(line);
    const row: ParsedCsvRow = {};
    headers.forEach((h, idx) => {
      row[h] = vals[idx] ?? "";
    });
    return row;
  });
}

function mapRawModelName(rawModel: string): {
  provider: ProviderId;
  modelId: string;
  label: string;
} {
  const m = rawModel.toLowerCase();
  if (m.includes("gpt-4o-mini")) {
    return { provider: "openai", modelId: "gpt-4o-mini", label: "GPT-4o mini" };
  }
  if (m.includes("gpt-4.1")) {
    return { provider: "openai", modelId: "gpt-4.1", label: "GPT-4.1" };
  }
  if (m.includes("o3-mini")) {
    return { provider: "openai", modelId: "o3-mini", label: "o3-mini" };
  }
  if (m.includes("gpt-4")) {
    return { provider: "openai", modelId: "gpt-4o", label: "GPT-4o" };
  }
  if (m.includes("opus")) {
    return {
      provider: "anthropic",
      modelId: "claude-opus-5-5",
      label: "Claude Opus 5.5",
    };
  }
  if (m.includes("haiku")) {
    return {
      provider: "anthropic",
      modelId: "claude-haiku-5-5",
      label: "Claude Haiku 5.5",
    };
  }
  if (m.includes("claude") || m.includes("sonnet")) {
    return {
      provider: "anthropic",
      modelId: "claude-sonnet-5-5",
      label: "Claude Sonnet 5.5",
    };
  }
  if (m.includes("flash-lite")) {
    return {
      provider: "google",
      modelId: "gemini-2.5-flash-lite",
      label: "Gemini 2.5 Flash-Lite",
    };
  }
  if (m.includes("flash")) {
    return {
      provider: "google",
      modelId: "gemini-2.5-flash",
      label: "Gemini 2.5 Flash",
    };
  }
  if (m.includes("gemini")) {
    return {
      provider: "google",
      modelId: "gemini-2.5-pro",
      label: "Gemini 2.5 Pro",
    };
  }
  if (m.includes("codestral")) {
    return {
      provider: "mistral",
      modelId: "codestral-latest",
      label: "Codestral",
    };
  }
  if (m.includes("mistral-small")) {
    return {
      provider: "mistral",
      modelId: "mistral-small-latest",
      label: "Mistral Small",
    };
  }
  if (m.includes("mistral")) {
    return {
      provider: "mistral",
      modelId: "mistral-large-latest",
      label: "Mistral Large",
    };
  }
  if (m.includes("deepseek")) {
    return {
      provider: "deepseek",
      modelId: "deepseek-chat",
      label: "DeepSeek Chat",
    };
  }
  if (m.includes("llama") && m.includes("8b")) {
    return {
      provider: "together",
      modelId: "llama-3.1-8b",
      label: "Llama 3.1 8B",
    };
  }
  if (m.includes("llama")) {
    return {
      provider: "together",
      modelId: "llama-3.3-70b",
      label: "Llama 3.3 70B",
    };
  }
  return { provider: "openai", modelId: "gpt-4o", label: rawModel || "GPT-4o" };
}

function toNum(val: string | undefined): number {
  if (!val) return 0;
  const cleaned = val.replace(/[^0-9.]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Parses OpenAI / Anthropic style usage CSV exports into WorkloadLine items,
 * aggregating rows by model and normalizing into monthly averages.
 */
export function parseUsageCsvToWorkloadLines(csvText: string): WorkloadLine[] {
  const rows = parseCsvText(csvText);
  if (rows.length === 0) return [];

  const grouped = new Map<
    string,
    {
      provider: ProviderId;
      modelId: string;
      label: string;
      requests: number;
      inputTokens: number;
      outputTokens: number;
      cachedTokens: number;
    }
  >();

  for (const row of rows) {
    const rawModel =
      row["model"] || row["model_id"] || row["model_name"] || "gpt-4o";
    const mapped = mapRawModelName(rawModel);

    const requests =
      toNum(row["n_requests"]) ||
      toNum(row["requests"]) ||
      toNum(row["request_count"]) ||
      1000;

    const inputTokens =
      toNum(row["n_context_tokens_total"]) ||
      toNum(row["input_tokens"]) ||
      toNum(row["prompt_tokens"]) ||
      0;

    const outputTokens =
      toNum(row["n_generated_tokens_total"]) ||
      toNum(row["output_tokens"]) ||
      toNum(row["completion_tokens"]) ||
      0;

    const cachedTokens =
      toNum(row["cached_input_tokens"]) ||
      toNum(row["cache_read_input_tokens"]) ||
      0;

    if (inputTokens <= 0 && outputTokens <= 0) continue;

    const existing = grouped.get(mapped.modelId) ?? {
      ...mapped,
      requests: 0,
      inputTokens: 0,
      outputTokens: 0,
      cachedTokens: 0,
    };

    existing.requests += requests;
    existing.inputTokens += inputTokens;
    existing.outputTokens += outputTokens;
    existing.cachedTokens += cachedTokens;
    grouped.set(mapped.modelId, existing);
  }

  const result: WorkloadLine[] = [];
  let idx = 1;
  for (const item of grouped.values()) {
    const safeReqs = Math.max(1, Math.round(item.requests));
    const avgInput = Math.max(1, Math.round(item.inputTokens / safeReqs));
    const avgOutput = Math.max(1, Math.round(item.outputTokens / safeReqs));
    const prefixShare =
      item.inputTokens > 0
        ? Math.min(1, Math.max(0, Number((item.cachedTokens / item.inputTokens).toFixed(2))))
        : 0;

    result.push({
      id: `csv-line-${Date.now()}-${idx++}`,
      name: `${item.label} (Imported CSV)`,
      provider: item.provider,
      modelId: item.modelId,
      requestsPerMonth: safeReqs,
      avgInputTokens: avgInput,
      avgOutputTokens: avgOutput,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: prefixShare,
      batchableShare: 0,
      inferredFields: ["taskType", "qualityRequirement"],
    });
  }

  return result.slice(0, 10);
}
