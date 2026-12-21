interface RateBucket {
  timestamps: number[];
}

const buckets = new Map<string, RateBucket>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < windowMs);

  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    buckets.set(key, bucket);
    return { allowed: false, retryAfterSec };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  return { allowed: true, retryAfterSec: 0 };
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return headers.get("x-real-ip") ?? "unknown";
}

// Hard daily spend cap on the server's LLM key ($5.00/day max)
const DAILY_CAP_USD = 5.0;
const ESTIMATED_MAX_CALL_COST_USD = 0.0025; // ~$0.0025 max per intake call on gpt-4o-mini / gemini-2.5-flash-lite

interface DailySpendState {
  utcDay: string;
  spentUsd: number;
}

let dailySpend: DailySpendState = {
  utcDay: new Date().toISOString().slice(0, 10),
  spentUsd: 0,
};

function rollDayIfNeeded() {
  const today = new Date().toISOString().slice(0, 10);
  if (dailySpend.utcDay !== today) {
    dailySpend = { utcDay: today, spentUsd: 0 };
  }
}

export function canSpendLlmBudget(): {
  allowed: boolean;
  spentUsd: number;
  capUsd: number;
} {
  rollDayIfNeeded();
  const allowed = dailySpend.spentUsd + ESTIMATED_MAX_CALL_COST_USD <= DAILY_CAP_USD;
  return { allowed, spentUsd: dailySpend.spentUsd, capUsd: DAILY_CAP_USD };
}

export function recordLlmSpend(actualUsd: number = ESTIMATED_MAX_CALL_COST_USD) {
  rollDayIfNeeded();
  dailySpend.spentUsd += Math.max(0, actualUsd);
}
