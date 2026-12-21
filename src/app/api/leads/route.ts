import { NextResponse } from "next/server";
import { sendReportEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { LeadCaptureSchema } from "@/lib/schemas";
import { getPublicReport, saveLead } from "@/lib/storage";

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const rate = checkRateLimit(`lead:${ip}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Try again in ${rate.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = LeadCaptureSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide a valid email address." },
      { status: 400 }
    );
  }

  const reportRecord = await getPublicReport(parsed.data.reportId);
  if (!reportRecord) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }

  await saveLead(parsed.data);

  const origin =
    process.env.NEXT_PUBLIC_APP_URL ||
    req.headers.get("origin") ||
    "https://tokentrim.meterline.dev";
  const reportUrl = `${origin}/r/${parsed.data.reportId}`;

  const emailResult = await sendReportEmail({
    to: parsed.data.email,
    reportUrl,
    monthlySavings: reportRecord.report.monthlySavings,
    annualSavings: reportRecord.report.annualSavings,
    alertOnly: parsed.data.alertOnly,
  });

  return NextResponse.json({
    ok: true,
    emailSent: emailResult.sent,
    reportUrl,
  });
}
