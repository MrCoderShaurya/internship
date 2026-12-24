import { NextResponse } from "next/server";
import { z } from "zod";
import { getModelById } from "@/lib/models";
import {
  canSpendLlmBudget,
  checkRateLimit,
  getClientIp,
  recordLlmSpend,
} from "@/lib/rate-limit";

const SpotCheckSchema = z.object({
  prompt: z.string().trim().min(5).max(600),
  currentModelId: z.string().min(1),
  recommendedModelId: z.string().min(1),
});

const TIMEOUT_MS = 12_000;
const MAX_OUTPUT_TOKENS = 250;

async function runPrompt(
  modelId: string,
  prompt: string
): Promise<{ text: string; latencyMs: number; note?: string }> {
  const start = Date.now();
  const openaiKey = process.env.OPENAI_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  const modelSpec = getModelById(modelId);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    // Use native provider if key is available; otherwise proxy via available Gemini/OpenAI key with system role context
    if (modelSpec?.provider === "openai" && openaiKey) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openaiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: modelId === "gpt-4.1" ? "gpt-4.1" : modelId === "gpt-4o-mini" ? "gpt-4o-mini" : "gpt-4o",
          max_tokens: MAX_OUTPUT_TOKENS,
          temperature: 0.3,
          messages: [{ role: "user", content: prompt }],
        }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      recordLlmSpend(0.002);
      return {
        text: data.choices?.[0]?.message?.content?.trim() || "(empty response)",
        latencyMs: Date.now() - start,
      };
    }

    if (geminiKey) {
      const geminiModel =
        modelSpec?.tierClass === "flagship"
          ? "gemini-2.5-pro"
          : modelSpec?.tierClass === "mid"
            ? "gemini-2.5-flash"
            : "gemini-2.5-flash-lite";

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: MAX_OUTPUT_TOKENS,
            },
          }),
          signal: controller.signal,
        }
      );
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      recordLlmSpend(0.0015);
      return {
        text:
          data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
          "(empty response)",
        latencyMs: Date.now() - start,
        note:
          modelSpec?.provider !== "google"
            ? `Simulated using ${geminiModel} (${modelSpec?.tierClass ?? "comparable"} tier)`
            : undefined,
      };
    }

    throw new Error("NO_LIVE_KEY");
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const rate = checkRateLimit(`spotcheck:${ip}`, 5, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Spot-check rate limit reached. Try again in ${rate.retryAfterSec}s.`,
      },
      { status: 429 }
    );
  }

  const budget = canSpendLlmBudget();
  if (!budget.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: "Daily LLM budget cap ($5.00/day) reached. Try again tomorrow.",
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = SpotCheckSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Prompt must be between 5 and 600 characters." },
      { status: 400 }
    );
  }

  if (!process.env.OPENAI_API_KEY && !process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Live spot-check is disabled because no server LLM key is configured.",
      },
      { status: 200 }
    );
  }

  try {
    const [current, recommended] = await Promise.all([
      runPrompt(parsed.data.currentModelId, parsed.data.prompt),
      runPrompt(parsed.data.recommendedModelId, parsed.data.prompt),
    ]);

    return NextResponse.json({
      ok: true,
      current,
      recommended,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error && err.name === "AbortError"
            ? "Spot-check timed out. Please try a shorter prompt."
            : "Live spot-check failed. Your cost calculation above is unaffected.",
      },
      { status: 200 }
    );
  }
}
