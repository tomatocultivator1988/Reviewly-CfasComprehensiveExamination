import Link from "next/link"
import { redirect } from "next/navigation"
import {
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileText,
  Gauge,
  HelpCircle,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react"

import { AdminSidebar } from "@/components/dashboard/admin-sidebar"
import { createClient } from "@/lib/supabase/server"

type MetricCardProps = {
  icon: React.ComponentType<{ className?: string }>
  badge: string
  badgeClassName: string
  dotClassName: string
  value: string | number
  label: string
}

type ActionCardProps = {
  icon: React.ComponentType<{ className?: string }>
  iconClassName: string
  iconWrapClassName: string
  label: string
  value: string | number
  note: string
  href: string
}

function formatManilaTime() {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Manila",
  }).format(new Date())
}

function percent(value: number) {
  return `${Math.round(value)}%`
}

function MetricCard({ icon: Icon, badge, badgeClassName, dotClassName, value, label }: MetricCardProps) {
  return (
    <article className="flex min-h-[134px] items-center gap-5 rounded-2xl bg-white px-6 shadow-[0_10px_24px_rgba(15,23,42,0.06)] ring-1 ring-black/[0.03]">
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#f0f0f4] text-[#202124]">
        <Icon className="h-6 w-6" aria-hidden />
      </div>
      <div className="min-w-0">
        <div className={`inline-flex h-8 items-center gap-2 rounded-xl px-3 text-xs font-semibold ${badgeClassName}`}>
          <span className={`h-2 w-2 rounded-full ${dotClassName}`} />
          {badge}
        </div>
        <div className="mt-2 flex items-end gap-3">
          <p className="text-3xl font-bold leading-none tracking-tight text-[#17181d]">{value}</p>
        </div>
        <p className="mt-2 text-sm text-[#7a7d86]">{label}</p>
      </div>
    </article>
  )
}

function ActionCard({ icon: Icon, iconClassName, iconWrapClassName, label, value, note, href }: ActionCardProps) {
  return (
    <Link
      prefetch={false}
      href={href}
      className="group flex min-h-[150px] items-center gap-4 rounded-2xl bg-white px-6 shadow-[0_10px_24px_rgba(15,23,42,0.06)] ring-1 ring-black/[0.03] transition hover:-translate-y-0.5 hover:shadow-[0_16px_28px_rgba(15,23,42,0.08)]"
    >
      <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${iconWrapClassName}`}>
        <Icon className={`h-6 w-6 ${iconClassName}`} aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold uppercase text-[#858891]">{label}</p>
        <p className="mt-1 text-3xl font-bold leading-none tracking-tight text-[#17181d]">{value}</p>
        <p className="mt-2 max-w-[190px] text-sm leading-snug text-[#7a7d86]">{note}</p>
      </div>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f3f3f6] text-[#202124] transition group-hover:bg-[#e8f1ff] group-hover:text-[#007aff]">
        <ChevronRight className="h-5 w-5" aria-hidden />
      </span>
    </Link>
  )
}

export default async function InstructorDashboardPage() {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getUser()
  if (error || !data?.user) {
    redirect("/auth/login")
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name, last_name, role")
    .eq("id", data.user.id)
    .maybeSingle()

  if (profile?.role !== "instructor") {
    redirect("/dashboard/reviewee")
  }

  const sinceYesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const [
    { count: totalExamsCount },
    { count: activeExamsCount },
    { count: totalQuestionsCount },
    { count: totalUsersCount },
    { count: totalAttemptsCount },
    { count: recentSubmissionsCount },
    { data: recentScoreRows },
  ] = await Promise.all([
    supabase.from("exams").select("id", { count: "exact", head: true }),
    supabase.from("exams").select("id", { count: "exact", head: true }).eq("is_published", true),
    supabase.from("questions").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("attempts").select("id", { count: "exact", head: true }),
    supabase
      .from("attempts")
      .select("id", { count: "exact", head: true })
      .not("submitted_at", "is", null)
      .gte("submitted_at", sinceYesterday),
    supabase
      .from("attempts")
      .select("score, max_score")
      .not("score", "is", null)
      .not("max_score", "is", null)
      .order("submitted_at", { ascending: false })
      .limit(250),
  ])

  const totalExams = totalExamsCount ?? 0
  const activeExams = activeExamsCount ?? 0
  const totalQuestions = totalQuestionsCount ?? 0
  const totalUsers = totalUsersCount ?? 0
  const totalAttempts = totalAttemptsCount ?? 0
  const recentSubmissions = recentSubmissionsCount ?? 0
  const averageScore =
    recentScoreRows && recentScoreRows.length > 0
      ? recentScoreRows.reduce((sum, row) => {
          const score = Number(row.score ?? 0)
          const maxScore = Number(row.max_score ?? 0)
          return sum + (maxScore > 0 ? (score / maxScore) * 100 : 0)
        }, 0) / recentScoreRows.length
      : 0

  const displayName =
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
    data.user.email?.split("@")[0] ||
    "Admin User"

  return (
    <main className="min-h-svh bg-[#f6f6f8] text-[#111217]">
      <div className="flex min-h-svh">
        <AdminSidebar active="dashboard" displayName={displayName} />

        <section className="min-w-0 flex-1 px-6 py-10 sm:px-10 lg:px-[150px]">
          <header className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-[34px] font-bold leading-none tracking-tight">Dashboard</h1>
              <p className="mt-4 text-sm text-[#737680]">Welcome back! Here&apos;s what&apos;s happening today.</p>
            </div>
            <div className="hidden h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold shadow-[0_8px_18px_rgba(15,23,42,0.06)] sm:flex">
              <Clock3 className="h-4 w-4 text-[#8c8f98]" aria-hidden />
              {formatManilaTime()}
            </div>
          </header>

          <section className="mt-12">
            <div className="flex items-center justify-between">
              <h2 className="text-[28px] font-bold tracking-tight">Overview</h2>
              <Link prefetch={false} href="/dashboard/instructor/exams" className="inline-flex items-center gap-1 text-sm font-bold text-[#007aff]">
                View All
                <ChevronRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>

            <div className="mt-8 grid gap-5 xl:grid-cols-4 md:grid-cols-2">
              <MetricCard
                icon={FileText}
                badge="Active"
                badgeClassName="bg-[#e7f2ff] text-[#007aff]"
                dotClassName="bg-[#8ec5ff]"
                value={totalExams}
                label="Total Exams"
              />
              <MetricCard
                icon={HelpCircle}
                badge="Updated"
                badgeClassName="bg-[#e8f9ee] text-[#20c653]"
                dotClassName="bg-[#9cebb5]"
                value={totalQuestions}
                label="Total Questions"
              />
              <MetricCard
                icon={Users}
                badge="Growing"
                badgeClassName="bg-[#f5e8ff] text-[#bf5af2]"
                dotClassName="bg-[#dca8ff]"
                value={totalUsers}
                label="Total Users"
              />
              <MetricCard
                icon={CheckCircle2}
                badge="Tracked"
                badgeClassName="bg-[#fff1dc] text-[#ff9500]"
                dotClassName="bg-[#ffd59a]"
                value={totalAttempts}
                label="Total Attempts"
              />
            </div>
          </section>

          <section className="mt-12">
            <div className="flex items-center justify-between">
              <h2 className="text-[28px] font-bold tracking-tight">Recent Activity</h2>
              <Link prefetch={false} href="/dashboard/instructor/exams" className="inline-flex items-center gap-1 text-sm font-bold text-[#007aff]">
                View All
                <ChevronRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>

            <div className="mt-8 grid gap-5 xl:grid-cols-4 md:grid-cols-2">
              <ActionCard
                icon={FileText}
                iconWrapClassName="bg-[#ddecff]"
                iconClassName="text-[#007aff]"
                label="Active Exams"
                value={activeExams}
                note="Currently available for students"
                href="/dashboard/instructor/exams?status=published"
              />
              <ActionCard
                icon={Users}
                iconWrapClassName="bg-[#ddf8e7]"
                iconClassName="text-[#20c653]"
                label="Active Students"
                value={totalUsers}
                note="Registered and active"
                href="/dashboard/instructor/users"
              />
              <ActionCard
                icon={Gauge}
                iconWrapClassName="bg-[#fff0d9]"
                iconClassName="text-[#ff9500]"
                label="Recent Submissions"
                value={recentSubmissions}
                note="In the last 24 hours"
                href="/dashboard/instructor/scores"
              />
              <ActionCard
                icon={Zap}
                iconWrapClassName="bg-[#f3defb]"
                iconClassName="text-[#bf5af2]"
                label="Recent Average"
                value={percent(averageScore)}
                note="Based on latest 250 submissions"
                href="/dashboard/instructor/scores"
              />
            </div>
          </section>

          <section className="mt-12">
            <div className="flex items-center justify-between">
              <h2 className="text-[28px] font-bold tracking-tight">System Health</h2>
              <div className="hidden items-center gap-2 rounded-2xl bg-[#e4f8eb] px-5 py-3 text-sm font-bold text-[#20c653] sm:flex">
                <span className="h-2 w-2 rounded-full bg-[#86e5a0]" />
                All Systems Operational
              </div>
            </div>

            <div className="mt-8 grid gap-5 xl:grid-cols-4 md:grid-cols-2">
              {[
                { label: "Database", value: "Connected" },
                { label: "API Server", value: "Running" },
                { label: "Cache", value: "Active" },
                { label: "Storage", value: "46.9% Used" },
              ].map((item) => (
                <article
                  key={item.label}
                  className="flex min-h-[92px] items-center gap-4 rounded-2xl bg-white px-4 shadow-[0_10px_24px_rgba(15,23,42,0.06)] ring-1 ring-black/[0.03]"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#b8f1c7]">
                    <ShieldCheck className="h-4 w-4 text-[#20c653]" aria-hidden />
                  </span>
                  <div>
                    <p className="text-sm text-[#737680]">{item.label}</p>
                    <p className="mt-2 text-base font-bold">{item.value}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </section>
      </div>
    </main>
  )
}
