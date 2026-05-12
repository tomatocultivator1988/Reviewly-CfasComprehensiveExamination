import { ShieldCheck, Timer, BookOpenCheck, BarChart3, Lock, Layers } from "lucide-react"

const features = [
  {
    icon: Timer,
    title: "Server-enforced timers",
    body: "Exam clocks run on the server, so reviewees get a fair window even after refresh, network drops, or device switches.",
  },
  {
    icon: ShieldCheck,
    title: "Integrity by default",
    body: "Per-attempt question shuffling, tab-switch tracking, and full audit logs keep your assessments trustworthy.",
  },
  {
    icon: BookOpenCheck,
    title: "Question banks that scale",
    body: "Organize items by subject, topic, and difficulty. Reuse them across mock exams, quizzes, and diagnostics.",
  },
  {
    icon: BarChart3,
    title: "Readiness, not just scores",
    body: "Track topic-level mastery and surface readiness levels so reviewees know exactly where to focus next.",
  },
  {
    icon: Lock,
    title: "Secure auth & 2FA",
    body: "Email verification, password resets, and optional two-factor authentication out of the box.",
  },
  {
    icon: Layers,
    title: "Built for review centers",
    body: "Programs, batches, instructors, and reviewees — modeled the way real review centers actually operate.",
  },
]

export function Features() {
  return (
    <section id="features" className="relative">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Why Reviewly</p>
          <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Everything a review center needs. Nothing it doesn&apos;t.
          </h2>
          <p className="mt-4 text-pretty text-base leading-relaxed text-muted-foreground">
            A focused toolkit for delivering credible, calm, and modern online examinations — from authoring to results.
          </p>
        </div>

        <ul className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, body }) => (
            <li
              key={title}
              className="group relative flex flex-col gap-3 rounded-3xl border border-border/60 bg-card p-6 shadow-[0_1px_0_0_rgba(255,255,255,0.6)_inset,0_10px_24px_-18px_rgba(15,23,42,0.18)] transition hover:-translate-y-0.5 hover:shadow-[0_1px_0_0_rgba(255,255,255,0.6)_inset,0_18px_32px_-20px_rgba(15,23,42,0.22)]"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="text-base font-semibold text-foreground">{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
