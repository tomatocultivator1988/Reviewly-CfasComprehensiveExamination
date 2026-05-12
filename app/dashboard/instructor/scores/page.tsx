import Link from "next/link"
import { redirect } from "next/navigation"
import { CheckCircle2, Clock3, FileText, Trophy, UserRound } from "lucide-react"

import { AdminSidebar } from "@/components/dashboard/admin-sidebar"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"

type AttemptRow = {
  id: string
  user_id: string
  status: string
  started_at: string
  submitted_at: string | null
  score: number | null
  max_score: number | null
  exams:
    | { title: string; passing_score: number; programs: { code: string; name: string } | { code: string; name: string }[] | null }
    | { title: string; passing_score: number; programs: { code: string; name: string } | { code: string; name: string }[] | null }[]
    | null
}

function getExam(attempt: AttemptRow) {
  return Array.isArray(attempt.exams) ? attempt.exams[0] : attempt.exams
}

function getProgram(
  exam: { programs: { code: string; name: string } | { code: string; name: string }[] | null } | null | undefined,
): { code: string; name: string } | null {
  if (!exam?.programs) return null
  return Array.isArray(exam.programs) ? exam.programs[0] : exam.programs
}

function yearSortKey(code: string | null): number {
  if (!code) return 9999
  const match = code.match(/YEAR-(\d+)/i)
  if (!match) return 9998
  return Number(match[1])
}

function pct(score: number | null, maxScore: number | null) {
  const scoreValue = Number(score ?? 0)
  const maxValue = Number(maxScore ?? 0)
  return maxValue > 0 ? Math.round((scoreValue / maxValue) * 100) : 0
}

function formatTimestamp(value: string | null) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(
    date,
  )
}

export default async function ViewScoresPage() {
  const supabase = await createClient()
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) redirect("/auth/login")

  const { data: profile } = await supabase.from("profiles").select("first_name, last_name, role").eq("id", user.id).maybeSingle()
  if (profile?.role !== "instructor") redirect("/dashboard/reviewee")

  const displayAdminName = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || user.email?.split("@")[0] || "Admin User"

  const [{ data: attempts, error: attemptsError }, { data: profiles }] = await Promise.all([
    supabase
      .from("attempts")
      .select("id, user_id, status, started_at, submitted_at, score, max_score, exams(title, passing_score, programs(code, name))")
      .order("started_at", { ascending: false }),
    supabase.from("profiles").select("id, first_name, last_name, role"),
  ])

  const profileMap = new Map((profiles ?? []).map((row) => [row.id, row]))
  const attemptRows = (attempts ?? []) as AttemptRow[]
  const completedRows = attemptRows.filter((attempt) => attempt.status !== "in_progress")
  const averageScore =
    completedRows.length > 0
      ? completedRows.reduce((sum, attempt) => sum + pct(attempt.score, attempt.max_score), 0) / completedRows.length
      : 0
  const passedCount = completedRows.filter((attempt) => {
    const exam = getExam(attempt)
    return pct(attempt.score, attempt.max_score) >= Number(exam?.passing_score ?? 0)
  }).length

  const groupedByYear = attemptRows.reduce((map, attempt) => {
    const exam = getExam(attempt)
    const program = getProgram(exam)
    const key = program?.code ?? "UNASSIGNED"
    const label = program?.name ? `${program.name} (${program.code})` : program?.code ?? "Unassigned year"
    const existing = map.get(key)
    if (existing) {
      existing.rows.push(attempt)
    } else {
      map.set(key, { key, label, sortKey: yearSortKey(program?.code ?? null), rows: [attempt] })
    }
    return map
  }, new Map<string, { key: string; label: string; sortKey: number; rows: AttemptRow[] }>())

  const yearGroups = [...groupedByYear.values()].sort((a, b) => {
    if (a.sortKey !== b.sortKey) return a.sortKey - b.sortKey
    return a.label.localeCompare(b.label)
  })

  return (
    <main className="min-h-svh bg-[#f6f6f8] text-[#111217]">
      <div className="flex min-h-svh">
        <AdminSidebar active="scores" displayName={displayAdminName} />

        <section className="min-w-0 flex-1 px-6 py-10 sm:px-10 lg:px-[150px]">
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-[34px] font-bold leading-none tracking-tight">View Scores</h1>
              <p className="mt-4 text-sm text-[#737680]">Track submitted exam attempts and passing results.</p>
            </div>
            <Button asChild className="rounded-xl bg-[#007aff] text-white hover:bg-[#005bd3]">
              <Link href="/dashboard/instructor/exams">Manage Exams</Link>
            </Button>
          </header>

          <div className="mt-8 grid gap-5 md:grid-cols-4">
            {[
              { label: "Total Attempts", value: attemptRows.length, icon: FileText, color: "bg-[#e7f2ff] text-[#007aff]" },
              { label: "Submitted", value: completedRows.length, icon: CheckCircle2, color: "bg-[#e8f8ee] text-[#34c759]" },
              { label: "Passed", value: passedCount, icon: Trophy, color: "bg-[#fff1dc] text-[#ff9500]" },
              { label: "Average", value: `${Math.round(averageScore)}%`, icon: Clock3, color: "bg-[#f5e8ff] text-[#bf5af2]" },
            ].map((card) => {
              const Icon = card.icon
              return (
                <article key={card.label} className="flex min-h-[118px] items-center gap-4 rounded-2xl bg-white px-6 shadow-[0_10px_24px_rgba(15,23,42,0.06)] ring-1 ring-black/[0.03]">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${card.color}`}>
                    <Icon className="h-6 w-6" aria-hidden />
                  </div>
                  <div>
                    <p className="text-3xl font-bold leading-none">{card.value}</p>
                    <p className="mt-2 text-sm text-[#737680]">{card.label}</p>
                  </div>
                </article>
              )
            })}
          </div>

          <section className="mt-8 overflow-hidden rounded-2xl bg-white shadow-[0_10px_24px_rgba(15,23,42,0.06)] ring-1 ring-black/[0.03]">
            <div className="border-b border-black/[0.06] px-6 py-5">
              <h2 className="text-xl font-bold">Attempt Scores</h2>
              <p className="mt-1 text-sm text-[#737680]">Shows the latest attempts (in progress and submitted).</p>
            </div>

            {attemptsError ? (
              <p className="m-6 rounded-xl bg-[#ffebe9] px-4 py-3 text-sm font-medium text-[#ff3b30]">
                Unable to load scores. Make sure instructor attempt read policies are applied.
              </p>
            ) : null}

            <div className="divide-y divide-black/[0.06]">
              {yearGroups.map((group) => (
                <section key={group.key} className="py-2">
                  <div className="sticky top-[72px] z-10 bg-white/95 px-6 py-4 backdrop-blur">
                    <h3 className="text-sm font-bold uppercase tracking-wide text-[#737680]">{group.label}</h3>
                    <p className="mt-1 text-xs text-[#a0a3aa]">{group.rows.length} attempts</p>
                  </div>

                  <div className="divide-y divide-black/[0.06]">
                    {group.rows.map((attempt) => {
                      const exam = getExam(attempt)
                      const userProfile = profileMap.get(attempt.user_id)
                      const studentName =
                        userProfile && [userProfile.first_name, userProfile.last_name].filter(Boolean).join(" ")
                          ? [userProfile.first_name, userProfile.last_name].filter(Boolean).join(" ")
                          : `User ${attempt.user_id.slice(0, 8)}`
                      const percentage = pct(attempt.score, attempt.max_score)
                      const passingScore = Number(exam?.passing_score ?? 0)
                      const isSubmitted = attempt.status !== "in_progress"
                      const passed = isSubmitted && percentage >= passingScore
                      const scoreValue = Number(attempt.score ?? 0)
                      const maxValue = Number(attempt.max_score ?? 0)

                      return (
                        <article key={attempt.id} className="px-6 py-5">
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="flex min-w-0 items-center gap-4">
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e5e5ea]">
                                <UserRound className="h-5 w-5" aria-hidden />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-bold">{studentName}</p>
                                <p className="mt-1 truncate text-xs text-[#737680]">{attempt.user_id}</p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={
                                  passed
                                    ? "rounded-full bg-[#e8f8ee] px-3 py-1 text-xs font-bold text-[#34c759]"
                                    : isSubmitted
                                      ? "rounded-full bg-[#ffe9e7] px-3 py-1 text-xs font-bold text-[#ff3b30]"
                                      : "rounded-full bg-black/[0.06] px-3 py-1 text-xs font-bold text-[#737680]"
                                }
                              >
                                {isSubmitted ? (passed ? `Passed • ${percentage}%` : `Failed • ${percentage}%`) : "In progress"}
                              </span>
                            </div>
                          </div>

                          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            <div className="rounded-xl bg-[#f6f6f8] p-3">
                              <p className="text-[11px] font-bold uppercase tracking-wide text-[#86868b]">Exam</p>
                              <p className="mt-1 truncate text-sm font-semibold text-[#111217]">
                                {exam?.title ?? "Unknown exam"}
                              </p>
                            </div>
                            <div className="rounded-xl bg-[#f6f6f8] p-3">
                              <p className="text-[11px] font-bold uppercase tracking-wide text-[#86868b]">Score</p>
                              <p className="mt-1 text-sm font-semibold text-[#111217]">
                                {scoreValue} / {maxValue}{" "}
                                <span className="text-xs font-medium text-[#737680]">(Passing {passingScore}%)</span>
                              </p>
                            </div>
                            <div className="rounded-xl bg-[#f6f6f8] p-3">
                              <p className="text-[11px] font-bold uppercase tracking-wide text-[#86868b]">Started</p>
                              <p className="mt-1 text-sm font-semibold text-[#111217]">{formatTimestamp(attempt.started_at)}</p>
                            </div>
                            <div className="rounded-xl bg-[#f6f6f8] p-3">
                              <p className="text-[11px] font-bold uppercase tracking-wide text-[#86868b]">Submitted</p>
                              <p className="mt-1 text-sm font-semibold text-[#111217]">
                                {formatTimestamp(attempt.submitted_at)}
                              </p>
                            </div>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                </section>
              ))}
            </div>

            {attemptRows.length === 0 && !attemptsError ? (
              <p className="px-6 py-10 text-center text-sm text-[#737680]">No exam attempts yet.</p>
            ) : null}
          </section>
        </section>
      </div>
    </main>
  )
}
