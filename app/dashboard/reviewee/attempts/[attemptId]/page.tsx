import Link from "next/link"
import { notFound, redirect } from "next/navigation"

import { ExamRunner } from "@/components/reviewee/exam-runner"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { gradeAnswer, prepareQuestionsForAttempt, remainingSeconds, type ExamQuestion } from "@/lib/exam-delivery"

type AttemptPageProps = {
  params: Promise<{ attemptId: string }>
}

type AttemptRecord = {
  id: string
  exam_id: string
  status: "in_progress" | "submitted" | "graded"
  started_at: string
  submitted_at: string | null
  score: number | null
  max_score: number | null
  exams: {
    title: string
    duration_minutes: number
    passing_score: number
  } | {
    title: string
    duration_minutes: number
    passing_score: number
  }[] | null
}

export default async function AttemptPage({ params }: AttemptPageProps) {
  const { attemptId } = await params
  const supabase = await createClient()
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    redirect("/auth/login")
  }

  const { data: attempt, error: attemptError } = await supabase
    .from("attempts")
    .select("id, exam_id, status, started_at, submitted_at, score, max_score, exams(title, duration_minutes, passing_score)")
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .maybeSingle<AttemptRecord>()

  if (attemptError || !attempt) {
    notFound()
  }

  const exam = Array.isArray(attempt.exams) ? attempt.exams[0] : attempt.exams
  if (!exam) notFound()

  async function submitAttempt(formData: FormData) {
    "use server"

    async function sleep(ms: number) {
      await new Promise((resolve) => setTimeout(resolve, ms))
    }

    function shouldRetry(error: unknown): boolean {
      if (!error || typeof error !== "object") return false
      const anyErr = error as { status?: number; message?: string; code?: string }
      const status = anyErr.status
      if (status && [429, 500, 502, 503, 504].includes(status)) return true
      const message = (anyErr.message ?? "").toLowerCase()
      if (message.includes("timeout") || message.includes("timed out") || message.includes("fetch failed")) return true
      // PostgREST / Supabase may throw without status; keep this conservative.
      return false
    }

    async function withRetry<T>(operationName: string, fn: () => Promise<T>): Promise<T> {
      const maxAttempts = 3
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          return await fn()
        } catch (error) {
          const canRetry = attempt < maxAttempts && shouldRetry(error)
          console.warn(`[submitAttempt] ${operationName} failed (attempt ${attempt}/${maxAttempts})`, error)
          if (!canRetry) throw error
          const backoffMs = 250 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 250)
          await sleep(backoffMs)
        }
      }
      // Unreachable, but TS likes it.
      throw new Error("Retry attempts exhausted.")
    }

    const submittedAttemptId = formData.get("attempt_id")
    if (typeof submittedAttemptId !== "string" || !submittedAttemptId) {
      redirect("/dashboard/reviewee/exams?error=submit")
    }

    const serverSupabase = await createClient()
    const {
      data: { user: currentUser },
    } = await serverSupabase.auth.getUser()

    if (!currentUser) redirect("/auth/login")

    const { data: activeAttempt, error: activeAttemptError } = await serverSupabase
      .from("attempts")
      .select("id, exam_id, user_id, status, exams(duration_minutes)")
      .eq("id", submittedAttemptId)
      .eq("user_id", currentUser.id)
      .maybeSingle()

    if (activeAttemptError || !activeAttempt) {
      redirect("/dashboard/reviewee/exams?error=submit")
    }

    if (activeAttempt.status !== "in_progress") {
      redirect(`/dashboard/reviewee/attempts/${submittedAttemptId}`)
    }

    const { data: questions } = await serverSupabase
      .from("questions")
      .select("id, question_text, question_type, options, correct_answer, points, sort_order")
      .eq("exam_id", activeAttempt.exam_id)
      .order("sort_order", { ascending: true })

    const questionRows = (questions ?? []) as ExamQuestion[]
    const answerRows = questionRows.map((question) => {
      const result = gradeAnswer(question, formData.get(`answer_${question.id}`))
      return {
        attempt_id: submittedAttemptId,
        question_id: question.id,
        answer: result.answer,
        is_correct: result.isCorrect,
        points_awarded: result.pointsAwarded,
      }
    })

    if (answerRows.length > 0) {
      await withRetry("upsert attempt_answers", async () => {
        const { error } = await serverSupabase
          .from("attempt_answers")
          .upsert(answerRows, { onConflict: "attempt_id,question_id" })
        if (error) throw error
      })
    }

    const score = answerRows.reduce((total, answer) => total + Number(answer.points_awarded ?? 0), 0)
    const maxScore = questionRows.reduce((total, question) => total + Number(question.points ?? 1), 0)

    await withRetry("update attempts status", async () => {
      const { error } = await serverSupabase
        .from("attempts")
        .update({
          status: "submitted",
          submitted_at: new Date().toISOString(),
          score,
          max_score: maxScore,
          updated_at: new Date().toISOString(),
        })
        .eq("id", submittedAttemptId)
        .eq("user_id", currentUser.id)
      if (error) throw error
    })

    redirect(`/dashboard/reviewee/attempts/${submittedAttemptId}`)
  }

  if (attempt.status !== "in_progress") {
    const score = Number(attempt.score ?? 0)
    const maxScore = Number(attempt.max_score ?? 0)
    const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0

    return (
      <main className="min-h-svh bg-background">
        <section className="mx-auto max-w-3xl px-6 py-10">
          <p className="text-sm font-medium text-primary">Exam submitted</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{exam.title}</h1>
          <div className="mt-6 rounded-3xl border border-border/60 bg-card p-6">
            <p className="text-5xl font-bold tracking-tight">{percentage}%</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Score: {score} / {maxScore} | Passing: {exam.passing_score}%
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button asChild className="rounded-full">
                <Link href="/dashboard/reviewee/exams">Choose another exam</Link>
              </Button>
              <Button asChild variant="secondary" className="rounded-full">
                <Link href="/dashboard/reviewee">Back to dashboard</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
    )
  }

  const { data: questions, error: questionsError } = await supabase
    .from("questions")
    .select("id, question_text, question_type, options, points, sort_order")
    .eq("exam_id", attempt.exam_id)
    .order("sort_order", { ascending: true })

  if (questionsError) {
    notFound()
  }

  const { data: answers } = await supabase
    .from("attempt_answers")
    .select("question_id, answer")
    .eq("attempt_id", attempt.id)

  const selectedAnswers = (answers ?? []).reduce<Record<string, string>>((map, answer) => {
    if (answer.answer != null) map[answer.question_id] = String(answer.answer)
    return map
  }, {})

  const deliveredQuestions = prepareQuestionsForAttempt((questions ?? []) as ExamQuestion[], attempt.id)
  const secondsLeft = remainingSeconds(attempt.started_at, exam.duration_minutes)

  if (deliveredQuestions.length === 0) {
    return (
      <main className="min-h-svh bg-background">
        <section className="mx-auto max-w-3xl px-6 py-10">
          <h1 className="text-3xl font-semibold tracking-tight">{exam.title}</h1>
          <p className="mt-4 rounded-2xl border border-border/70 bg-card p-5 text-sm text-muted-foreground">
            This exam has no questions yet. Please ask your instructor to add or import questions before taking it.
          </p>
          <Button asChild className="mt-5 rounded-full">
            <Link href="/dashboard/reviewee/exams">Back to exams</Link>
          </Button>
        </section>
      </main>
    )
  }

  return (
    <main className="min-h-svh bg-background">
      <ExamRunner
        attemptId={attempt.id}
        title={exam.title}
        durationMinutes={exam.duration_minutes}
        remainingSeconds={secondsLeft}
        questions={deliveredQuestions}
        selectedAnswers={selectedAnswers}
        submitAction={submitAttempt}
      />
    </main>
  )
}
