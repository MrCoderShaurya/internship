import { describe, expect, it } from "vitest";
import { parseUsageCsvToWorkloadLines } from "./csv-import";

describe("Usage CSV Import", () => {
  it("parses and aggregates OpenAI usage CSV rows by model", () => {
    const csv = [
      "model,n_requests,n_context_tokens_total,n_generated_tokens_total",
      "gpt-4o-2024-08-06,1000,1500000,300000",
      "gpt-4o-2024-08-06,1000,2500000,500000",
      "gpt-4o-mini,5000,2500000,250000",
    ].join("\n");

    const lines = parseUsageCsvToWorkloadLines(csv);
    expect(lines).toHaveLength(2);

    const gpt4o = lines.find((l) => l.modelId === "gpt-4o");
    expect(gpt4o).toBeDefined();
    expect(gpt4o!.requestsPerMonth).toBe(2000);
    expect(gpt4o!.avgInputTokens).toBe(2000);
    expect(gpt4o!.avgOutputTokens).toBe(400);
  });

  it("parses Anthropic usage CSV with cache_read_input_tokens", () => {
    const csv = [
      "model,requests,input_tokens,output_tokens,cache_read_input_tokens",
      "claude-3-5-sonnet-20241022,10000,20000000,4000000,12000000",
    ].join("\n");

    const lines = parseUsageCsvToWorkloadLines(csv);
    expect(lines).toHaveLength(1);
    expect(lines[0].provider).toBe("anthropic");
    expect(lines[0].modelId).toBe("claude-sonnet-5-5");
    expect(lines[0].repeatedPrefixShare).toBeCloseTo(0.6, 2);
  });

  it("returns empty array for empty or header-only CSV", () => {
    expect(parseUsageCsvToWorkloadLines("")).toEqual([]);
    expect(parseUsageCsvToWorkloadLines("model,requests,input_tokens")).toEqual([]);
  });
});
