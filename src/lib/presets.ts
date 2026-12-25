import type { WorkloadLine } from "./types";

export interface WorkloadPreset {
  id: string;
  label: string;
  summary: string;
  lines: WorkloadLine[];
}

export const WORKLOAD_PRESETS: WorkloadPreset[] = [
  {
    id: "support-and-tagger",
    label: "Support Bot + Nightly Tagger",
    summary: "High-savings mix: frontier chat + bulk classification",
    lines: [
      {
        id: "preset-support-1",
        name: "Customer Support Bot",
        provider: "openai",
        modelId: "gpt-4o",
        requestsPerMonth: 120_000,
        avgInputTokens: 2_200,
        avgOutputTokens: 400,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.65,
        batchableShare: 0,
        inferredFields: [],
      },
      {
        id: "preset-tagger-2",
        name: "Nightly Ticket Tagger",
        provider: "openai",
        modelId: "gpt-4o",
        requestsPerMonth: 200_000,
        avgInputTokens: 650,
        avgOutputTokens: 45,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0.35,
        batchableShare: 0.9,
        inferredFields: [],
      },
    ],
  },
  {
    id: "coding-copilot",
    label: "Series A Coding Copilot",
    summary: "Must-stay-frontier code gen with caching & routing",
    lines: [
      {
        id: "preset-code-1",
        name: "IDE Code Assistant",
        provider: "anthropic",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 90_000,
        avgInputTokens: 3_500,
        avgOutputTokens: 650,
        taskType: "code_generation",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixShare: 0.55,
        batchableShare: 0,
        inferredFields: [],
      },
    ],
  },
  {
    id: "already-lean",
    label: "Lean Open-Weight Pipeline",
    summary: "Already-efficient <$50/mo workload",
    lines: [
      {
        id: "preset-lean-1",
        name: "Fast Classifier",
        provider: "together",
        modelId: "llama-3.1-8b",
        requestsPerMonth: 50_000,
        avgInputTokens: 500,
        avgOutputTokens: 60,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0.2,
        batchableShare: 0.5,
        inferredFields: [],
      },
    ],
  },
];
