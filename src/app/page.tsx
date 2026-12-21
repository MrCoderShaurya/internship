import { WorkloadBuilder } from "@/components/WorkloadBuilder";

const FAQS = [
  {
    q: "Is my data stored?",
    a: "Your form inputs stay in your browser's localStorage until you click Calculate. When you generate a report, only model names, token volumes, and savings are saved to create your shareable link. Email and company name are optional and never shown on public report URLs.",
  },
  {
    q: "How accurate is this?",
    a: "Every per-token, prompt-caching, and batch rate comes directly from official provider pricing pages (OpenAI, Anthropic, Google, Mistral, DeepSeek, and Together AI). Levers are applied sequentially so caching and batch savings are never double-counted on a replaced model.",
  },
  {
    q: "How do you decide which models can replace my current one?",
    a: "Each model is ranked Tier 1 (Frontier), Tier 2 (Strong), or Tier 3 (Lightweight) per task type using public benchmarks and provider documentation. We only recommend models that meet your chosen quality requirement.",
  },
  {
    q: "Where is AI used in this tool?",
    a: "Only in the optional plain-English intake box to convert your description into structured fields, which you review before calculation. All cost math and recommendations are 100% deterministic.",
  },
  {
    q: "What is Meterline's 20% committed capacity?",
    a: "Meterline pools committed API capacity across providers and runs a routing gateway, passing a flat 20% discount off list prices to teams with recurring workloads.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-400 font-bold text-slate-950">
              T
            </span>
            <span className="text-base font-bold tracking-tight text-white">
              TokenTrim
            </span>
            <span className="text-xs text-slate-400">by Meterline</span>
          </div>
          <a
            href="#faq"
            className="text-sm text-slate-300 hover:text-white transition"
          >
            FAQ &amp; Methodology
          </a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-14 space-y-16">
        <section className="max-w-3xl space-y-4">
          <p className="inline-flex items-center rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-300">
            Free · No login required · 6 providers · 19 models
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Stop overpaying for frontier LLM tokens.
          </h1>
          <p className="text-base text-slate-300 sm:text-lg leading-relaxed">
            Describe your LLM workload in plain English or fill in your volumes.
            Get an instant, non-double-counted breakdown of model downgrades,
            prompt caching, batch pricing, and routing savings.
          </p>
        </section>

        <WorkloadBuilder />

        {/* Social proof (labeled as mocked per assignment guidelines) */}
        <section
          aria-label="Testimonials"
          className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-6"
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
              What engineering teams say
            </h2>
            <span className="text-[11px] rounded bg-slate-800 px-2 py-0.5 text-slate-400">
              Mocked examples for launch preview
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <blockquote className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-300">
              &ldquo;We were sending 180k ticket-tagging calls a month to GPT-4o. Switching that
              single line to batch + small tier cut our bill by $1,400/mo.&rdquo;
              <footer className="mt-2 text-xs text-slate-400">
                — VP Engineering, Series A SaaS (Mocked)
              </footer>
            </blockquote>
            <blockquote className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-300">
              &ldquo;Finally a calculator that doesn&apos;t double-count caching on a model it
              already told me to replace.&rdquo;
              <footer className="mt-2 text-xs text-slate-400">
                — Staff ML Engineer, Seed DevTools (Mocked)
              </footer>
            </blockquote>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="space-y-4">
          <h2 className="text-xl font-bold text-white">Frequently Asked Questions</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-xl border border-slate-800 bg-slate-900/60 p-5"
              >
                <h3 className="text-sm font-semibold text-white">{item.q}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-400">
        TokenTrim by Meterline · Deterministic LLM Cost Optimizer
      </footer>
    </div>
  );
}
