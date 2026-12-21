export async function sendReportEmail(params: {
  to: string;
  reportUrl: string;
  monthlySavings: number;
  annualSavings: number;
  alertOnly: boolean;
}): Promise<{ sent: boolean; reason?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { sent: false, reason: "RESEND_API_KEY not configured" };
  }

  const from = process.env.RESEND_FROM_EMAIL || "TokenTrim by Meterline <onboarding@resend.dev>";
  const subject = params.alertOnly
    ? "Price-drop alerts enabled for your LLM stack — TokenTrim"
    : `Your LLM Cost Report: Save $${Math.round(params.annualSavings).toLocaleString()}/year`;

  const html = params.alertOnly
    ? `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;">
        <h2 style="margin:0 0 12px;">Your stack is already lean</h2>
        <p style="color:#444;line-height:1.5;">We've saved your workload configuration and will email you when any provider drops prices for your models.</p>
        <p style="margin:24px 0;"><a href="${params.reportUrl}" style="background:#0f766e;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;">View your saved report</a></p>
        <p style="font-size:12px;color:#777;">TokenTrim by Meterline</p>
      </div>`
    : `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;">
        <h2 style="margin:0 0 12px;">Your LLM Cost Optimization Report</h2>
        <p style="color:#444;line-height:1.5;">Estimated savings: <strong>$${Math.round(params.monthlySavings).toLocaleString()}/month</strong> ($${Math.round(params.annualSavings).toLocaleString()}/year).</p>
        <p style="margin:24px 0;"><a href="${params.reportUrl}" style="background:#0f766e;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;">Open your shareable report</a></p>
        ${
          params.monthlySavings >= 1000
            ? `<p style="color:#0f766e;font-weight:600;">Because your workload saves over $1,000/month, you qualify for Meterline's 20% committed-capacity gateway.</p>`
            : ""
        }
        <p style="font-size:12px;color:#777;">TokenTrim by Meterline</p>
      </div>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject,
        html,
      }),
    });
    if (!res.ok) {
      return { sent: false, reason: `Resend HTTP ${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : "Email send failed",
    };
  }
}
