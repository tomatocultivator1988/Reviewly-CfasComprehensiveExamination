import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { RevieweeStats } from "@/components/dashboard/reviewee-stats"

export default async function RevieweeDashboardPage() {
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

  if (profile?.role === "instructor") {
    redirect("/dashboard/instructor")
  }

  const { count: enrolledProgramsCount } = await supabase
    .from("programs")
    .select("id", { count: "exact", head: true })
    .eq("is_active", true)

  const { count: publishedExamsCount } = await supabase
    .from("exams")
    .select("id", { count: "exact", head: true })
    .eq("is_published", true)

  const { data: latestAttempt } = await supabase
    .from("attempts")
    .select("score, max_score, status")
    .eq("user_id", data.user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  const hasFinishedAttempt =
    latestAttempt &&
    (latestAttempt.status === "submitted" || latestAttempt.status === "graded") &&
    typeof latestAttempt.score === "number" &&
    typeof latestAttempt.max_score === "number" &&
    latestAttempt.max_score > 0

  const lastScoreLabel = hasFinishedAttempt
    ? `${Math.round((latestAttempt.score! / latestAttempt.max_score!) * 100)}%`
    : "—"

  const displayName = profile?.first_name ?? data.user.email?.split("@")[0] ?? "there"

  return (
    <DashboardShell
      title={`Hi, ${displayName}`}
      subtitle="Pick an exam from the list, answer the questions, and submit when you’re done. Your score is saved automatically."
      primaryActionLabel="View exams"
      primaryActionHref="/dashboard/reviewee/exams"
    >
      <RevieweeStats
        categoriesCount={enrolledProgramsCount ?? 0}
        examsAvailable={publishedExamsCount ?? 0}
        lastScoreLabel={lastScoreLabel}
      />
    </DashboardShell>
  )
}
