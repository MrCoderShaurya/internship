import { MODELS, getModelById } from "./models";
import type {
  LineOptimizationResult,
  ModelOptionComparison,
  ModelSpec,
  OptimizationReport,
  QualityRequirement,
  TaskQualityRank,
  TaskType,
  WorkloadLine,
} from "./types";

export const METERLINE_COMMITTED_DISCOUNT = 0.2;

/**
 * Share of requests assumed to be "easy" (e.g., greetings, simple lookups,
 * boilerplate formatting) that a small model can handle without quality loss
 * when routing is applied on top of a flagship or mid-tier model.
 */
export const ROUTING_EASY_SHARE_BY_TASK: Record<TaskType, number> = {
  classification_extraction: 0.75,
  rag_qa: 0.6,
  summarisation: 0.55,
  chat: 0.5,
  code_generation: 0.35,
  agentic_multistep: 0.25,
};

export function maxAllowedRank(requirement: QualityRequirement): TaskQualityRank {
  switch (requirement) {
    case "must_stay_frontier":
      return 1;
    case "good_enough":
      return 2;
    case "cheapest_that_works":
      return 3;
  }
}

export function calculateBaseMonthlyCost(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const inputTokensM = (requestsPerMonth * avgInputTokens) / 1_000_000;
  const outputTokensM = (requestsPerMonth * avgOutputTokens) / 1_000_000;
  return inputTokensM * model.inputPer1M + outputTokensM * model.outputPer1M;
}

function calculateCachedMonthlyCost(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
  repeatedPrefixShare: number
): number {
  const clampedPrefix = Math.min(1, Math.max(0, repeatedPrefixShare));
  const inputTokensM = (requestsPerMonth * avgInputTokens) / 1_000_000;
  const outputTokensM = (requestsPerMonth * avgOutputTokens) / 1_000_000;

  const uncachedInputM = inputTokensM * (1 - clampedPrefix);
  const cachedInputM = inputTokensM * clampedPrefix;

  const effectiveInputCost =
    uncachedInputM * model.inputPer1M +
    cachedInputM * model.inputPer1M * model.cacheReadMultiplier;

  return effectiveInputCost + outputTokensM * model.outputPer1M;
}

function buildTopOptions(
  line: WorkloadLine,
  eligibleModels: ModelSpec[],
  currentModel: ModelSpec
): ModelOptionComparison[] {
  const sorted = [...eligibleModels].sort((a, b) => {
    const costA = calculateBaseMonthlyCost(
      a,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    const costB = calculateBaseMonthlyCost(
      b,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    return costA - costB;
  });

  const topThree = sorted.slice(0, 3);
  if (!topThree.some((m) => m.id === currentModel.id) && topThree.length === 3) {
    // Keep top 3 cheapest eligible options; they are what the user compares.
  }

  return topThree.map((model) => {
    const monthlyCost = calculateBaseMonthlyCost(
      model,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    const qualityRank = model.qualityByTask[line.taskType];
    const rankLabel =
      qualityRank === 1 ? "Frontier" : qualityRank === 2 ? "Strong" : "Lightweight";

    let tradeOff = model.notes;
    if (model.id === currentModel.id) {
      tradeOff = `Your current model (${rankLabel} for this task).`;
    } else if (qualityRank > currentModel.qualityByTask[line.taskType]) {
      tradeOff = `${rankLabel} tier — lower cost with acceptable quality for ${line.qualityRequirement.replace(/_/g, " ")}.`;
    }

    return {
      model,
      monthlyCost,
      qualityRank,
      tradeOff,
    };
  });
}

function buildLineReason(
  currentModel: ModelSpec,
  recommendedModel: ModelSpec,
  downgradeSavings: number,
  cachingSavings: number,
  batchSavings: number,
  routingSavings: number,
  line: WorkloadLine
): string {
  const parts: string[] = [];

  if (recommendedModel.id !== currentModel.id && downgradeSavings > 0.01) {
    parts.push(
      `Switch from ${currentModel.name} to ${recommendedModel.name} (meets "${line.qualityRequirement.replace(/_/g, " ")}" quality at lower per-token rates)`
    );
  } else {
    parts.push(`Keep ${currentModel.name} (already optimal for your quality tier)`);
  }

  const extraLevers: string[] = [];
  if (cachingSavings > 0.01) extraLevers.push("prompt caching");
  if (batchSavings > 0.01) extraLevers.push("24h batch pricing");
  if (routingSavings > 0.01) extraLevers.push("easy-request routing");

  if (extraLevers.length > 0) {
    return `${parts[0]}, then layer ${extraLevers.join(", ")}.`;
  }
  return `${parts[0]}.`;
}

export function optimizeWorkloadLine(line: WorkloadLine): LineOptimizationResult {
  const currentModel = getModelById(line.modelId);
  if (!currentModel) {
    throw new Error(`Unknown modelId: ${line.modelId}`);
  }

  const currentMonthlyCost = calculateBaseMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  // 1. Model Downgrade (applied first; subsequent levers apply ONLY to recommendedModel)
  const allowedRank = maxAllowedRank(line.qualityRequirement);
  const eligibleModels = MODELS.filter(
    (m) => m.qualityByTask[line.taskType] <= allowedRank
  );

  const candidates = eligibleModels.length > 0 ? eligibleModels : [currentModel];
  const cheapestEligible = candidates.reduce((best, candidate) => {
    const bestCost = calculateBaseMonthlyCost(
      best,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    const candCost = calculateBaseMonthlyCost(
      candidate,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    return candCost < bestCost ? candidate : best;
  }, currentModel);

  const recommendedModel =
    calculateBaseMonthlyCost(
      cheapestEligible,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    ) < currentMonthlyCost
      ? cheapestEligible
      : currentModel;

  const afterDowngradeCost = calculateBaseMonthlyCost(
    recommendedModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );
  const downgradeSavings = Math.max(0, currentMonthlyCost - afterDowngradeCost);

  // 2. Prompt Caching (applied on recommendedModel)
  const afterCachingCost = calculateCachedMonthlyCost(
    recommendedModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
    line.repeatedPrefixShare
  );
  const cachingSavings = Math.max(0, afterDowngradeCost - afterCachingCost);

  // 3. Batch Pricing (applied on remaining cost after caching)
  const clampedBatch = Math.min(1, Math.max(0, line.batchableShare));
  const batchDiscountFactor = 1 - clampedBatch * recommendedModel.batchDiscount;
  const afterBatchCost = afterCachingCost * batchDiscountFactor;
  const batchSavings = Math.max(0, afterCachingCost - afterBatchCost);

  // 4. Smart Routing (only if recommendedModel is NOT already small-tier)
  let routingSavings = 0;
  let routingAssumedSplit = 0;

  if (recommendedModel.tierClass !== "small") {
    const smallModels = MODELS.filter((m) => m.tierClass === "small");
    const cheapestSmall = smallModels.reduce((best, candidate) => {
      const bestCost =
        calculateCachedMonthlyCost(
          best,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens,
          line.repeatedPrefixShare
        ) *
        (1 - clampedBatch * best.batchDiscount);
      const candCost =
        calculateCachedMonthlyCost(
          candidate,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens,
          line.repeatedPrefixShare
        ) *
        (1 - clampedBatch * candidate.batchDiscount);
      return candCost < bestCost ? candidate : best;
    }, smallModels[0]);

    if (cheapestSmall) {
      const smallEquivalentCost =
        calculateCachedMonthlyCost(
          cheapestSmall,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens,
          line.repeatedPrefixShare
        ) *
        (1 - clampedBatch * cheapestSmall.batchDiscount);

      if (smallEquivalentCost < afterBatchCost) {
        routingAssumedSplit = ROUTING_EASY_SHARE_BY_TASK[line.taskType];
        routingSavings = Math.max(
          0,
          routingAssumedSplit * (afterBatchCost - smallEquivalentCost)
        );
      }
    }
  }

  const afterRoutingCost = Math.max(0, afterBatchCost - routingSavings);

  // 5. Meterline Committed Capacity (flat 20% off remaining list-price spend)
  const committedCapacitySavings = afterRoutingCost * METERLINE_COMMITTED_DISCOUNT;
  const optimizedMonthlyCost = Math.max(
    0,
    afterRoutingCost - committedCapacitySavings
  );
  const totalMonthlySavings = Math.max(0, currentMonthlyCost - optimizedMonthlyCost);

  return {
    line,
    currentModel,
    recommendedModel,
    currentMonthlyCost,
    downgradeSavings,
    cachingSavings,
    batchSavings,
    routingSavings,
    committedCapacitySavings,
    optimizedBeforeMeterline: afterRoutingCost,
    optimizedMonthlyCost,
    totalMonthlySavings,
    reason: buildLineReason(
      currentModel,
      recommendedModel,
      downgradeSavings,
      cachingSavings,
      batchSavings,
      routingSavings,
      line
    ),
    routingAssumedSplit,
    topOptions: buildTopOptions(line, candidates, currentModel),
  };
}

export function optimizeWorkload(lines: WorkloadLine[]): OptimizationReport {
  const results = lines.map(optimizeWorkloadLine);

  const currentMonthlySpend = results.reduce(
    (sum, r) => sum + r.currentMonthlyCost,
    0
  );
  const optimizedMonthlySpend = results.reduce(
    (sum, r) => sum + r.optimizedMonthlyCost,
    0
  );
  const optimizedBeforeMeterline = results.reduce(
    (sum, r) => sum + r.optimizedBeforeMeterline,
    0
  );

  const levers = results.reduce(
    (acc, r) => ({
      downgrade: acc.downgrade + r.downgradeSavings,
      caching: acc.caching + r.cachingSavings,
      batch: acc.batch + r.batchSavings,
      routing: acc.routing + r.routingSavings,
      committedCapacity: acc.committedCapacity + r.committedCapacitySavings,
    }),
    { downgrade: 0, caching: 0, batch: 0, routing: 0, committedCapacity: 0 }
  );

  const monthlySavings = Math.max(0, currentMonthlySpend - optimizedMonthlySpend);
  const annualSavings = monthlySavings * 12;
  const savingsPercent =
    currentMonthlySpend > 0 ? (monthlySavings / currentMonthlySpend) * 100 : 0;

  let tierRecommendation: OptimizationReport["tierRecommendation"] =
    "moderate_savings";
  if (monthlySavings >= 1000) {
    tierRecommendation = "high_savings";
  } else if (monthlySavings < 50) {
    tierRecommendation = "already_efficient";
  }

  return {
    currentMonthlySpend,
    optimizedMonthlySpend,
    optimizedBeforeMeterline,
    monthlySavings,
    annualSavings,
    savingsPercent,
    levers,
    lines: results,
    tierRecommendation,
  };
}
