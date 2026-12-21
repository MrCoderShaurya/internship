import { ImageResponse } from "next/og";
import { getPublicReport } from "@/lib/storage";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const stored = await getPublicReport(id);

  const currentSpend = stored
    ? `$${Math.round(stored.report.currentMonthlySpend).toLocaleString()}/mo`
    : "$—";
  const optimizedSpend = stored
    ? `$${Math.round(stored.report.optimizedMonthlySpend).toLocaleString()}/mo`
    : "$—";
  const annualSavings = stored
    ? `$${Math.round(stored.report.annualSavings).toLocaleString()}/yr`
    : "$0/yr";
  const savingsPct = stored
    ? `${Math.round(stored.report.savingsPercent)}%`
    : "0%";

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#090d11",
          color: "#f8fafc",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                backgroundColor: "#14b8a6",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: "22px",
                color: "#042f2e",
              }}
            >
              T
            </div>
            <span style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em" }}>
              TokenTrim by Meterline
            </span>
          </div>
          <span
            style={{
              fontSize: "20px",
              color: "#5eead4",
              backgroundColor: "#134e4a",
              padding: "8px 18px",
              borderRadius: "999px",
              fontWeight: 600,
            }}
          >
            LLM Cost Audit
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <span style={{ fontSize: "24px", color: "#94a3b8" }}>
            Potential Annual Savings
          </span>
          <div style={{ display: "flex", alignItems: "baseline", gap: "20px" }}>
            <span
              style={{
                fontSize: "92px",
                fontWeight: 800,
                color: "#2dd4bf",
                lineHeight: 1,
                letterSpacing: "-0.03em",
              }}
            >
              {annualSavings}
            </span>
            <span
              style={{
                fontSize: "34px",
                fontWeight: 700,
                color: "#ccfbf1",
              }}
            >
              ({savingsPct} reduction)
            </span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "32px",
            borderTop: "1px solid #1e293b",
            paddingTop: "28px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <span style={{ fontSize: "18px", color: "#94a3b8" }}>Current Spend</span>
            <span style={{ fontSize: "32px", fontWeight: 700, color: "#f1f5f9" }}>
              {currentSpend}
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <span style={{ fontSize: "18px", color: "#94a3b8" }}>Optimized Spend</span>
            <span style={{ fontSize: "32px", fontWeight: 700, color: "#2dd4bf" }}>
              {optimizedSpend}
            </span>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
