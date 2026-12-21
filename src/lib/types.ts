export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "together";

export type ModelTierClass = "flagship" | "mid" | "small";

export type TaskType =
  | "chat"
  | "classification_extraction"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic_multistep";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

/**
 * 1 = Frontier / Top-tier for this task
 * 2 = Strong / Production-grade ("good enough is fine")
 * 3 = Lightweight / High-efficiency ("cheapest that works")
 */
export type TaskQualityRank = 1 | 2 | 3;

export interface ModelSpec {
  id: string;
  name: string;
  provider: ProviderId;
  providerName: string;
  tierClass: ModelTierClass;
  /** USD per 1M input tokens */
  inputPer1M: number;
  /** USD per 1M output tokens */
  outputPer1M: number;
  /** Multiplier on inputPer1M for cached prefix reads (e.g. 0.5 = 50% off, 0.1 = 90% off, 1 = no caching) */
  cacheReadMultiplier: number;
  /** Discount on batch API (e.g. 0.5 = 50% off, 0 = no batch API) */
  batchDiscount: number;
  contextWindow: number;
  qualityByTask: Record<TaskType, TaskQualityRank>;
  notes: string;
}

export interface WorkloadLine {
  id: string;
  name: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** 0..1 share of input tokens that is a repeated prefix */
  repeatedPrefixShare: number;
  /** 0..1 share of requests that can wait up to 24h for batch pricing */
  batchableShare: number;
  /** Field names inferred by AI intake, if any */
  inferredFields?: string[];
}

export interface ModelOptionComparison {
  model: ModelSpec;
  monthlyCost: number;
  qualityRank: TaskQualityRank;
  tradeOff: string;
}

export interface LineOptimizationResult {
  line: WorkloadLine;
  currentModel: ModelSpec;
  recommendedModel: ModelSpec;
  currentMonthlyCost: number;
  downgradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
  committedCapacitySavings: number;
  optimizedBeforeMeterline: number;
  optimizedMonthlyCost: number;
  totalMonthlySavings: number;
  reason: string;
  routingAssumedSplit: number;
  topOptions: ModelOptionComparison[];
}

export interface LeverBreakdown {
  downgrade: number;
  caching: number;
  batch: number;
  routing: number;
  committedCapacity: number;
}

export interface OptimizationReport {
  currentMonthlySpend: number;
  optimizedMonthlySpend: number;
  optimizedBeforeMeterline: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercent: number;
  levers: LeverBreakdown;
  lines: LineOptimizationResult[];
  tierRecommendation: "high_savings" | "moderate_savings" | "already_efficient";
}
