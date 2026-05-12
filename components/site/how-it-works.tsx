const steps = [
  {
    n: "01",
    title: "Build your question bank",
    body: "Import or author multiple-choice items, organize by subject and topic, and tag for difficulty.",
  },
  {
    n: "02",
    title: "Schedule the exam",
    body: "Pick programs, set windows and durations, choose shuffle and integrity options. Publish in one click.",
  },
  {
    n: "03",
    title: "Reviewees take it calmly",
    body: "A distraction-free interface with autosave, server-side timing, and clear navigation keeps focus on the task.",
  },
  {
    n: "04",
    title: "Read the readiness signal",
    body: "Topic mastery, percentile, and a readiness band tell reviewees exactly where to spend their next study hour.",
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="relative bg-muted/40">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">How it works</p>
          <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            From question bank to readiness, in four calm steps.
          </h2>
        </div>

        <ol className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <li
              key={step.n}
              className="rounded-3xl border border-border/60 bg-card p-6 shadow-[0_1px_0_0_rgba(255,255,255,0.7)_inset,0_8px_24px_-20px_rgba(15,23,42,0.18)]"
            >
              <span className="text-sm font-semibold tabular-nums text-primary">{step.n}</span>
              <h3 className="mt-2 text-base font-semibold text-foreground">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
