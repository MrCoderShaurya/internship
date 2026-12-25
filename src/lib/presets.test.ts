import { describe, expect, it } from "vitest";
import { optimizeWorkload } from "./cost-engine";
import { WORKLOAD_PRESETS } from "./presets";
import { WorkloadInputArraySchema } from "./schemas";

describe("Workload Presets", () => {
  it("all built-in presets pass WorkloadInputArraySchema", () => {
    for (const preset of WORKLOAD_PRESETS) {
      const parsed = WorkloadInputArraySchema.safeParse(preset.lines);
      expect(parsed.success, `Preset ${preset.id} failed schema`).toBe(true);
    }
  });

  it("presets cover both high_savings (>$1,000/mo) and already_efficient (<$50/mo)", () => {
    const high = optimizeWorkload(WORKLOAD_PRESETS[0].lines);
    expect(high.tierRecommendation).toBe("high_savings");
    expect(high.monthlySavings).toBeGreaterThanOrEqual(1000);

    const lean = optimizeWorkload(WORKLOAD_PRESETS[2].lines);
    expect(lean.tierRecommendation).toBe("already_efficient");
    expect(lean.monthlySavings).toBeLessThan(50);
  });
});
