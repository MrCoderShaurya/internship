import { NextResponse } from "next/server";
import { optimizeWorkload } from "@/lib/cost-engine";
import { WorkloadInputArraySchema } from "@/lib/schemas";
import { saveReport } from "@/lib/storage";

export async function POST(req: Request) {
  let body: { lines?: unknown };
  try {
    body = (await req.json()) as { lines?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = WorkloadInputArraySchema.safeParse(body.lines);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid workload lines", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const report = optimizeWorkload(parsed.data);
  const stored = await saveReport(parsed.data, report);

  return NextResponse.json({
    id: stored.id,
    report: stored.report,
  });
}
