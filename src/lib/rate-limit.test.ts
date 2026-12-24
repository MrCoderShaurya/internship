import { describe, expect, it } from "vitest";
import {
  canSpendLlmBudget,
  checkRateLimit,
  recordLlmSpend,
} from "./rate-limit";

describe("Abuse Protection & Daily Spend Cap", () => {
  it("enforces per-IP sliding window rate limits", () => {
    const key = `test-ip-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const third = checkRateLimit(key, 2, 60_000);
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSec).toBeGreaterThan(0);
  });

  it("enforces the hard $5.00/day LLM spend cap", () => {
    expect(canSpendLlmBudget().allowed).toBe(true);
    recordLlmSpend(5.0);
    const afterCap = canSpendLlmBudget();
    expect(afterCap.allowed).toBe(false);
    expect(afterCap.spentUsd).toBeGreaterThanOrEqual(5.0);
  });
});
