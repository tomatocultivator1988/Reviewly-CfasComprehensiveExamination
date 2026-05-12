import Link from "next/link"
import { ArrowRight, ShieldCheck, Timer, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* soft ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-32 -z-10 mx-auto h-[420px] max-w-5xl rounded-full bg-primary/15 blur-3xl"
      />

      <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Built for review centers preparing students for board exams</span>
          </div>

          <h1 className="mt-6 text-balance text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-6xl">
            The calm, focused way to run online exams.
          </h1>

          <p className="mt-5 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            Reviewly gives review centers a fair, secure, and beautifully simple platform to deliver timed exams,
            measure readiness, and help reviewees walk into board exams with confidence.
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="rounded-full px-6">
              <Link href="/auth/sign-up">
                Start free
                <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="ghost" className="rounded-full px-6">
              <Link href="#how-it-works">See how it works</Link>
            </Button>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              SOC-friendly architecture
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Timer className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Server-enforced timers
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Made for focus
            </span>
          </div>
        </div>

        <ExamPreview />
      </div>
    </section>
  )
}

function ExamPreview() {
  return (
    <div className="relative mx-auto mt-14 max-w-4xl">
      <div
        aria-hidden="true"
        className="absolute inset-x-12 -bottom-6 h-12 rounded-full bg-foreground/10 blur-2xl"
      />
      <div className="overflow-hidden rounded-3xl border border-border/60 bg-card shadow-[0_30px_60px_-30px_rgba(15,23,42,0.25),0_2px_0_0_rgba(255,255,255,0.6)_inset]">
        {/* window chrome */}
        <div className="flex items-center gap-2 border-b border-border/60 bg-muted/40 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-destructive/70" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" aria-hidden="true" />
          <div className="ml-3 flex-1 truncate text-xs font-medium text-muted-foreground">
            CPA Mock Exam · Section 2 of 4
          </div>
          <div className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary tabular-nums">
            00:42:18
          </div>
        </div>

        {/* exam body */}
        <div className="grid gap-0 md:grid-cols-[1fr_240px]">
          <div className="p-6 sm:p-8">
            <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Question 12 of 40
            </div>
            <h3 className="mt-2 text-balance text-lg font-semibold leading-snug text-foreground sm:text-xl">
              Which of the following best describes the principle of conservatism in financial reporting?
            </h3>

            <ul className="mt-5 flex flex-col gap-2.5">
              {[
                "Recognize gains only when realized; recognize probable losses immediately.",
                "Apply the same accounting methods consistently across periods.",
                "Choose methods that present the most favorable view to investors.",
                "Disclose only information required by regulatory authorities.",
              ].map((opt, i) => (
                <li
                  key={i}
                  className={
                    "flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm transition " +
                    (i === 0
                      ? "border-primary/40 bg-primary/5 text-foreground ring-1 ring-primary/20"
                      : "border-border/60 bg-card text-muted-foreground hover:bg-muted/50")
                  }
                >
                  <span
                    className={
                      "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold " +
                      (i === 0
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground")
                    }
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span>{opt}</span>
                </li>
              ))}
            </ul>
          </div>

          <aside className="border-t border-border/60 bg-muted/30 p-5 md:border-l md:border-t-0">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Question map
            </div>
            <div className="mt-3 grid grid-cols-8 gap-1.5 md:grid-cols-5">
              {Array.from({ length: 40 }).map((_, i) => {
                const state =
                  i < 11 ? "answered" : i === 11 ? "current" : i === 14 || i === 22 ? "flagged" : "todo"
                return (
                  <span
                    key={i}
                    className={
                      "flex h-7 items-center justify-center rounded-md text-[11px] font-semibold tabular-nums " +
                      (state === "answered"
                        ? "bg-primary/15 text-primary"
                        : state === "current"
                          ? "bg-primary text-primary-foreground"
                          : state === "flagged"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-card text-muted-foreground ring-1 ring-inset ring-border/60")
                    }
                  >
                    {i + 1}
                  </span>
                )
              })}
            </div>

            <dl className="mt-5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Answered</dt>
                <dd className="font-semibold tabular-nums text-foreground">11 / 40</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Flagged</dt>
                <dd className="font-semibold tabular-nums text-foreground">2</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Time per Q</dt>
                <dd className="font-semibold tabular-nums text-foreground">1:03 avg</dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    </div>
  )
}
