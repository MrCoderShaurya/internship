import { NextResponse } from "next/server";
import { buildIntakeUserPrompt, INTAKE_SYSTEM_PROMPT } from "@/lib/prompts";
import {
  canSpendLlmBudget,
  checkRateLimit,
  getClientIp,
  recordLlmSpend,
} from "@/lib/rate-limit";
import { IntakeResponseSchema } from "@/lib/schemas";

const MAX_INPUT_LENGTH = 1500;
const TIMEOUT_MS = 12_000;

async function callOpenAI(description: string): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("NO_KEY");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.INTAKE_OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.1,
        max_tokens: 1200,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: INTAKE_SYSTEM_PROMPT },
          { role: "user", content: buildIntakeUserPrompt(description) },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`OpenAI HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("Empty OpenAI response");
    recordLlmSpend(0.0015);
    return content;
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(description: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("NO_KEY");

  const model = process.env.INTAKE_GEMINI_MODEL || "gemini-2.5-flash-lite";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: INTAKE_SYSTEM_PROMPT }] },
          contents: [
            { role: "user", parts: [{ text: buildIntakeUserPrompt(description) }] },
          ],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 1200,
            responseMimeType: "application/json",
          },
        }),
        signal: controller.signal,
      }
    );

    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!content) throw new Error("Empty Gemini response");
    recordLlmSpend(0.001);
    return content;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const rate = checkRateLimit(`intake:${ip}`, 12, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        fallback: true,
        reason: `Rate limit reached. Please use the manual form below or try again in ${rate.retryAfterSec}s.`,
      },
      { status: 429 }
    );
  }

  let body: { description?: unknown };
  try {
    body = (await req.json()) as { description?: unknown };
  } catch {
    return NextResponse.json(
      { ok: false, fallback: true, reason: "Invalid request payload." },
      { status: 400 }
    );
  }

  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  if (description.length < 8) {
    return NextResponse.json(
      {
        ok: false,
        fallback: true,
        reason: "Please enter at least a short sentence describing your workload.",
      },
      { status: 400 }
    );
  }
  if (description.length > MAX_INPUT_LENGTH) {
    return NextResponse.json(
      {
        ok: false,
        fallback: true,
        reason: `Description exceeds ${MAX_INPUT_LENGTH} characters. Shorten it or use the manual form.`,
      },
      { status: 400 }
    );
  }

  const budget = canSpendLlmBudget();
  if (!budget.allowed) {
    return NextResponse.json(
      {
        ok: false,
        fallback: true,
        reason:
          "Daily AI intake budget cap ($5.00/day) reached. Please fill in your workload manually below—all calculations still work identically.",
      },
      { status: 429 }
    );
  }

  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);

  if (!hasOpenAI && !hasGemini) {
    return NextResponse.json(
      {
        ok: false,
        fallback: true,
        reason:
          "AI intake is currently turned off (no server LLM key configured). Use the manual workload builder below.",
      },
      { status: 200 }
    );
  }

  try {
    const rawJson = hasOpenAI
      ? await callOpenAI(description)
      : await callGemini(description);

    const parsedJson = JSON.parse(rawJson) as unknown;
    const validated = IntakeResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      return NextResponse.json(
        {
          ok: false,
          fallback: true,
          reason:
            "AI returned data that didn't match our workload schema. Please review or enter fields manually below.",
        },
        { status: 200 }
      );
    }

    const lines = validated.data.lines.map((line, idx) => ({
      ...line,
      id: line.id || `line-${Date.now()}-${idx + 1}`,
    }));

    return NextResponse.json({
      ok: true,
      lines,
      assumptionsSummary: validated.data.assumptionsSummary ?? null,
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      {
        ok: false,
        fallback: true,
        reason: isTimeout
          ? "AI intake timed out. Please use the manual form below."
          : "AI intake encountered an error. Switched to manual form.",
      },
      { status: 200 }
    );
  }
}
