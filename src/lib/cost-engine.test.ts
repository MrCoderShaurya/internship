import { describe, expect, it } from "vitest";
import {
  METERLINE_COMMITTED_DISCOUNT,
  calculateBaseMonthlyCost,
  optimizeWorkload,
  optimizeWorkloadLine,
} from "./cost-engine";
import { getModelById } from "./models";
import { IntakeResponseSchema, LeadCaptureSchema } from "./schemas";
import type { WorkloadLine } from "./types";

const baseLine: WorkloadLine = {
  id: "line-1",
  name: "Support Bot",
  provider: "openai",
  modelId: "gpt-4o",
  requestsPerMonth: 40_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 400,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixShare: 0.6,
  batchableShare: 0.0,
};

describe("Cost Engine", () => {
  it("calculates exact baseline monthly cost from published token prices", () => {
    const gpt4o = getModelById("gpt-4o")!;
    // 40,000 * 2,000 = 80M input tokens -> 80 * $2.50 = $200
    // 40,000 * 400 = 16M output tokens -> 16 * $10.00 = $160
    const cost = calculateBaseMonthlyCost(gpt4o, 40_000, 2_000, 400);
    expect(cost).toBeCloseTo(360, 6);
  });

  it("never double-counts levers: sum of lever savings equals total monthly savings", () => {
    const line: WorkloadLine = {
      ...baseLine,
      requestsPerMonth: 200_000,
      repeatedPrefixShare: 0.7,
      batchableShare: 0.5,
      qualityRequirement: "good_enough",
    };

    const result = optimizeWorkloadLine(line);
    const sumOfLevers =
      result.downgradeSavings +
      result.cachingSavings +
      result.batchSavings +
      result.routingSavings +
      result.committedCapacitySavings;

    expect(sumOfLevers).toBeCloseTo(result.totalMonthlySavings, 6);
    expect(result.currentMonthlyCost - sumOfLevers).toBeCloseTo(
      result.optimizedMonthlyCost,
      6
    );
    // Caching savings must be computed on the recommendedModel, not on the replaced model
    expect(result.recommendedModel.id).not.toBe("gpt-4o");
    expect(result.cachingSavings).toBeLessThan(result.currentMonthlyCost - result.downgradeSavings);
  });

  it("respects 'must_stay_frontier' by never downgrading to rank 2 or 3 models", () => {
    const line: WorkloadLine = {
      ...baseLine,
      provider: "anthropic",
      modelId: "claude-opus-5-5",
      taskType: "code_generation",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0,
      batchableShare: 0,
    };

    const result = optimizeWorkloadLine(line);
    expect(result.recommendedModel.qualityByTask.code_generation).toBe(1);
    expect(result.routingSavings).toBeGreaterThan(0);
  });

  it("does not apply routing savings when recommended model is already small-tier", () => {
    const line: WorkloadLine = {
      ...baseLine,
      provider: "together",
      modelId: "llama-3.1-8b",
      taskType: "classification_extraction",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0,
      batchableShare: 0,
    };

    const result = optimizeWorkloadLine(line);
    expect(result.recommendedModel.tierClass).toBe("small");
    expect(result.routingSavings).toBe(0);
    expect(result.downgradeSavings).toBe(0);
  });

  it("applies batch discount only when the recommended model supports Batch API", () => {
    const deepseekLine: WorkloadLine = {
      ...baseLine,
      provider: "deepseek",
      modelId: "deepseek-flash",
      taskType: "classification_extraction",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0,
      batchableShare: 1.0,
    };
    const res = optimizeWorkloadLine(deepseekLine);
    // DeepSeek has batchDiscount = 0, and if it downgrades to a model with 0 batchDiscount (e.g. llama-3.1-8b), batchSavings is 0
    if (res.recommendedModel.batchDiscount === 0) {
      expect(res.batchSavings).toBe(0);
    }

    const anthropicLine: WorkloadLine = {
      ...baseLine,
      provider: "anthropic",
      modelId: "claude-haiku-5-5",
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0,
      batchableShare: 0.5,
    };
    const anthropicRes = optimizeWorkloadLine(anthropicLine);
    expect(anthropicRes.batchSavings).toBeGreaterThan(0);
  });

  it("applies Meterline 20% committed capacity discount on remaining spend", () => {
    const report = optimizeWorkload([baseLine]);
    const line = report.lines[0];
    expect(line.committedCapacitySavings).toBeCloseTo(
      line.optimizedBeforeMeterline * METERLINE_COMMITTED_DISCOUNT,
      6
    );
  });

  it("classifies <$50/mo savings as 'already_efficient' and >=$1,000/mo as 'high_savings'", () => {
    const smallReport = optimizeWorkload([
      {
        ...baseLine,
        provider: "together",
        modelId: "llama-3.1-8b",
        requestsPerMonth: 10_000,
        avgInputTokens: 500,
        avgOutputTokens: 100,
        qualityRequirement: "cheapest_that_works",
      },
    ]);
    expect(smallReport.monthlySavings).toBeLessThan(50);
    expect(smallReport.tierRecommendation).toBe("already_efficient");

    const largeReport = optimizeWorkload([
      {
        ...baseLine,
        provider: "anthropic",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 500_000,
        avgInputTokens: 3_000,
        avgOutputTokens: 800,
        qualityRequirement: "good_enough",
      },
    ]);
    expect(largeReport.monthlySavings).toBeGreaterThanOrEqual(1000);
    expect(largeReport.tierRecommendation).toBe("high_savings");
  });
});

describe("LLM Intake & Lead Schema Validation", () => {
  it("accepts valid structured LLM intake output with inferredFields", () => {
    const validPayload = {
      lines: [
        {
          name: "Customer Support Bot",
          provider: "openai",
          modelId: "gpt-4o",
          requestsPerMonth: 40000,
          avgInputTokens: 1800,
          avgOutputTokens: 350,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 0.65,
          batchableShare: 0.0,
          inferredFields: ["avgInputTokens", "avgOutputTokens", "repeatedPrefixShare"],
        },
      ],
      assumptionsSummary: "Estimated 1.8k input tokens due to long system prompt.",
    };

    const parsed = IntakeResponseSchema.safeParse(validPayload);
    expect(parsed.success).toBe(true);
  });

  it("rejects LLM output with unknown modelId or out-of-range shares", () => {
    const invalidModel = {
      lines: [
        {
          name: "Bad Model",
          provider: "openai",
          modelId: "gpt-99-invented",
          requestsPerMonth: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 1.5, // invalid > 1
          batchableShare: 0,
        },
      ],
    };

    const parsed = IntakeResponseSchema.safeParse(invalidModel);
    expect(parsed.success).toBe(false);
  });

  it("validates lead capture email and spend band", () => {
    expect(
      LeadCaptureSchema.safeParse({
        reportId: "rep_abc123",
        email: "cto@example.com",
        companyName: "Acme AI",
        role: "CTO",
        monthlySpendBand: "2500_10000",
      }).success
    ).toBe(true);

    expect(
      LeadCaptureSchema.safeParse({
        reportId: "rep_abc123",
        email: "not-an-email",
      }).success
    ).toBe(false);
  });
});
