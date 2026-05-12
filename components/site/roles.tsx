import { GraduationCap, PencilRuler, ShieldCheck } from "lucide-react"

const roles = [
  {
    icon: GraduationCap,
    label: "Reviewees",
    title: "Focus on the exam, not the tooling.",
    points: [
      "Distraction-free exam interface",
      "Question map, flagging, and autosave",
      "Topic-level readiness and recommendations",
    ],
  },
  {
    icon: PencilRuler,
    label: "Instructors",
    title: "Author once, reuse everywhere.",
    points: [
      "Curate question banks by subject and topic",
      "Build mock exams, quizzes, and diagnostics",
      "Review item analytics and student progress",
    ],
  },
  {
    icon: ShieldCheck,
    label: "Admins",
    title: "Run the program with confidence.",
    points: [
      "Manage programs, batches, and enrollments",
      "Audit logs for every sensitive action",
      "Granular roles and 2FA-protected access",
    ],
  },
]

export function Roles() {
  return (
    <section id="roles" className="relative">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">For your team</p>
          <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            One platform, three perspectives.
          </h2>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {roles.map(({ icon: Icon, label, title, points }) => (
            <article
              key={label}
              className="flex flex-col gap-4 rounded-3xl border border-border/60 bg-card p-6 shadow-[0_1px_0_0_rgba(255,255,255,0.6)_inset,0_10px_24px_-18px_rgba(15,23,42,0.18)]"
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {label}
                </span>
              </div>
              <h3 className="text-balance text-xl font-semibold text-foreground">{title}</h3>
              <ul className="mt-1 flex flex-col gap-2">
                {points.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                    <span className="leading-relaxed">{p}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
