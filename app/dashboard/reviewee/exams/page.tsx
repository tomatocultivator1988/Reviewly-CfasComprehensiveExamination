import Link from "next/link"
import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"

type RevieweeExamsPageProps = {
  searchParams: Promise<{ error?: string }>
}

export default async function RevieweeExamsPage({ searchParams }: RevieweeExamsPageProps) {
  const params = await searchParams
  const supabase = await createClient()
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    redirect("/auth/login")
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
  if (profile?.role === "instructor") {
    redirect("/dashboard/instructor")
  }

  const { data: exams, error: examsError } = await supabase
    .from("exams")
    .select("id, title, description, duration_minutes, passing_score, max_attempts")
    .eq("is_published", true)
    .order("created_at", { ascending: false })

  // Basic UX: surface attempt-limit errors from redirects.
  // Next.js exposes search params via props; keeping this lightweight by reading from the URL query string
  // is not available in server components, so we show a generic banner only when the query param is present
  // via Next navigation redirect.

  async function startAttempt(formData: FormData) {
    "use server"
    const examId = formData.get("exam_id")
    if (typeof examId !== "string" || !examId) return

    const serverSupabase = await createClient()
    const {
      data: { user: currentUser },
    } = await serverSupabase.auth.getUser()
    if (!currentUser) redirect("/auth/login")

    const { data: existingAttempt } = await serverSupabase
      .from("attempts")
      .select("id")
      .eq("exam_id", examId)
      .eq("user_id", currentUser.id)
      .eq("status", "in_progress")
      .maybeSingle()

    if (existingAttempt?.id) {
      redirect(`/dashboard/reviewee/attempts/${existingAttempt.id}`)
    }

    const { data: examRow } = await serverSupabase.from("exams").select("max_attempts").eq("id", examId).maybeSingle()
    const maxAttempts = Number(examRow?.max_attempts ?? 3)
    const { count: usedAttempts } = await serverSupabase
      .from("attempts")
      .select("id", { count: "exact", head: true })
      .eq("exam_id", examId)
      .eq("user_id", currentUser.id)
      .neq("status", "in_progress")

    if (Number.isFinite(maxAttempts) && maxAttempts > 0 && Number(usedAttempts ?? 0) >= maxAttempts) {
      redirect("/dashboard/reviewee/exams?error=max-attempts")
    }

    const { data: inserted, error } = await serverSupabase
      .from("attempts")
      .insert({
        exam_id: examId,
        user_id: currentUser.id,
        status: "in_progress",
      })
      .select("id")
      .single()

    if (error || !inserted) {
      redirect("/dashboard/reviewee/exams?error=start-failed")
    }

    redirect(`/dashboard/reviewee/attempts/${inserted.id}`)
  }

  return (
    <main className="min-h-svh bg-background">
      <section className="mx-auto max-w-5xl px-6 py-10">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-primary">Comprehensive exams</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">Choose a comprehensive exam</h1>
          </div>
          <Button asChild variant="secondary" className="rounded-full">
            <Link href="/dashboard/reviewee">Back to dashboard</Link>
          </Button>
        </div>

        {examsError ? (
          <p className="mt-6 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            Unable to load exams right now.
          </p>
        ) : null}

        {params.error === "max-attempts" ? (
          <p className="mt-6 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            You’ve reached the maximum number of attempts for this exam. Please contact your instructor if you need another try.
          </p>
        ) : null}

        <div className="mt-6 grid gap-4">
          {(exams ?? []).map((exam) => (
            <article key={exam.id} className="rounded-3xl border border-border/60 bg-card p-6">
              <h2 className="text-xl font-semibold">{exam.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{exam.description ?? "No description provided."}</p>
              <div className="mt-3 flex gap-4 text-sm text-muted-foreground">
                <span>{exam.duration_minutes} minutes</span>
                <span>Passing: {exam.passing_score}%</span>
                <span>Attempts: {Number(exam.max_attempts ?? 3)}</span>
              </div>
              <form action={startAttempt} className="mt-4">
                <input type="hidden" name="exam_id" value={exam.id} />
                <Button type="submit" className="rounded-full">
                  Start comprehensive exam
                </Button>
              </form>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
