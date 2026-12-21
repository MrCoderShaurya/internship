import { z } from "zod";
import { MODELS } from "./models";

const validModelIds = new Set(MODELS.map((m) => m.id));

export const ProviderIdSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "together",
]);

export const TaskTypeSchema = z.enum([
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multistep",
]);

export const QualityRequirementSchema = z.enum([
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
]);

export const WorkloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(120),
  provider: ProviderIdSchema,
  modelId: z
    .string()
    .refine((id) => validModelIds.has(id), { message: "Unknown modelId" }),
  requestsPerMonth: z.number().finite().min(1).max(1_000_000_000),
  avgInputTokens: z.number().finite().min(1).max(2_000_000),
  avgOutputTokens: z.number().finite().min(1).max(500_000),
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixShare: z.number().finite().min(0).max(1),
  batchableShare: z.number().finite().min(0).max(1),
  inferredFields: z.array(z.string()).optional(),
});

export const WorkloadInputArraySchema = z
  .array(WorkloadLineSchema)
  .min(1)
  .max(20);

export const IntakeLineSchema = WorkloadLineSchema.omit({ id: true }).extend({
  id: z.string().optional(),
  inferredFields: z.array(z.string()).default([]),
});

export const IntakeResponseSchema = z.object({
  lines: z.array(IntakeLineSchema).min(1).max(10),
  assumptionsSummary: z.string().max(400).optional(),
});

export const LeadCaptureSchema = z.object({
  reportId: z.string().min(4).max(64),
  email: z.string().email().max(254),
  companyName: z.string().max(120).optional().default(""),
  role: z.string().max(80).optional().default(""),
  monthlySpendBand: z
    .enum(["under_500", "500_2500", "2500_10000", "10000_plus", ""])
    .optional()
    .default(""),
  alertOnly: z.boolean().optional().default(false),
});

export type IntakeResponseParsed = z.infer<typeof IntakeResponseSchema>;
export type LeadCaptureInput = z.infer<typeof LeadCaptureSchema>;
