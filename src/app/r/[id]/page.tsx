import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ResultsView } from "@/components/ResultsView";
import { getPublicReport } from "@/lib/storage";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const stored = await getPublicReport(id);
  if (!stored) {
    return {
      title: "Report Not Found — TokenTrim by Meterline",
    };
  }

  const annual = Math.round(stored.report.annualSavings).toLocaleString("en-US");
  const pct = Math.round(stored.report.savingsPercent);
  const title = `Save $${annual}/yr (${pct}% less) on LLM APIs — TokenTrim`;
  const description = `Current spend: $${Math.round(
    stored.report.currentMonthlySpend
  ).toLocaleString("en-US")}/mo → Optimized: $${Math.round(
    stored.report.optimizedMonthlySpend
  ).toLocaleString("en-US")}/mo across ${stored.lines.length} workload(s).`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [
        {
          url: `/api/og/${id}`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`/api/og/${id}`],
    },
  };
}

async function ReportContent({ params }: PageProps) {
  const { id } = await params;
  const stored = await getPublicReport(id);

  if (!stored) {
    notFound();
  }

  return (
    <ResultsView
      reportId={stored.id}
      report={stored.report}
      isPublicSharePage
    />
  );
}

export default function PublicReportPage({ params }: PageProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-800/80 bg-slate-950/90">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-400 font-bold text-slate-950">
              T
            </span>
            <span className="text-base font-bold tracking-tight text-white">
              TokenTrim
            </span>
            <span className="text-xs text-slate-400">by Meterline</span>
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-sm font-medium text-slate-100 hover:bg-slate-700 transition"
          >
            Audit your own workload
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <Suspense
          fallback={
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-sm text-slate-400">
              Loading optimization report...
            </div>
          }
        >
          <ReportContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}
