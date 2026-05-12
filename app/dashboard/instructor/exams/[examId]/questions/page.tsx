import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import {
  ArrowLeft,
  Check,
  Clock3,
  Edit3,
  FileQuestion,
  FileText,
  Plus,
  Trash2,
  X,
} from "lucide-react"

import { ImportQuestionsForm } from "@/components/instructor/import-questions-form"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { parseQuestionImportFile, parseQuestionImportString } from "@/lib/question-import"

type PageProps = {
  params: Promise<{ examId: string }>
}

type QuestionRow = {
  id: string
  question_text: string
  question_type: string
  options: unknown
  correct_answer: unknown
  sort_order: number
}

function parseOptions(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map((option) => String(option))
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed.map((option) => String(option))
    } catch {
      return []
    }
  }
  return []
}

function parseCorrect(raw: unknown): string {
  if (raw == null) return ""
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw)
      return typeof parsed === "string" ? parsed : String(parsed)
    } catch {
      return raw
    }
  }
  if (typeof raw === "boolean") return raw ? "true" : "false"
  if (typeof raw === "number") return String(raw)
  return JSON.stringify(raw)
}

function optionLetter(index: number) {
  return String.fromCharCode(65 + index)
}

export default async function ExamQuestionsPage({ params }: PageProps) {
  const { examId } = await params
  const supabase = await createClient()
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) redirect("/auth/login")

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
  if (profile?.role !== "instructor") redirect("/dashboard/reviewee")

  const { data: exam, error: examError } = await supabase
    .from("exams")
    .select("id, title, description, duration_minutes, is_published, programs(name)")
    .eq("id", examId)
    .maybeSingle()

  if (examError || !exam) notFound()

  const { data: questions, error: questionsError } = await supabase
    .from("questions")
    .select("id, question_text, question_type, options, correct_answer, sort_order")
    .eq("exam_id", examId)
    .order("sort_order", { ascending: true })

  const { count: attemptCount } = await supabase
    .from("attempts")
    .select("id", { count: "exact", head: true })
    .eq("exam_id", examId)

  const program = Array.isArray(exam.programs) ? exam.programs[0] : exam.programs
  const qList = ((questions ?? []) as QuestionRow[]).sort((a, b) => a.sort_order - b.sort_order)

  async function addQuestion(formData: FormData) {
    "use server"

    const eid = formData.get("exam_id")
    const text = formData.get("question_text")
    const correctIdx = Number(formData.get("correct_index"))
    if (typeof eid !== "string" || typeof text !== "string" || !eid || !text.trim()) {
      redirect(`/dashboard/instructor/exams/${eid}/questions?error=invalid`)
    }

    const options = [0, 1, 2, 3]
      .map((index) => {
        const value = formData.get(`option_${index}`)
        return typeof value === "string" ? value.trim() : ""
      })
      .filter(Boolean)

    if (options.length < 2) redirect(`/dashboard/instructor/exams/${eid}/questions?error=options`)

    const safeCorrectIndex = Number.isFinite(correctIdx) && correctIdx >= 0 && correctIdx < options.length ? correctIdx : 0
    const serverSupabase = await createClient()
    const { data: last } = await serverSupabase
      .from("questions")
      .select("sort_order")
      .eq("exam_id", eid)
      .order("sort_order", { ascending: false })
      .limit(1)

    const sortOrder = last?.[0]?.sort_order != null ? last[0].sort_order + 1 : 1
    const { error } = await serverSupabase.from("questions").insert({
      exam_id: eid,
      question_text: text.trim(),
      question_type: "multiple_choice",
      options,
      correct_answer: options[safeCorrectIndex],
      sort_order: sortOrder,
    })

    if (error) redirect(`/dashboard/instructor/exams/${eid}/questions?error=insert`)
    redirect(`/dashboard/instructor/exams/${eid}/questions?success=added`)
  }

  async function deleteQuestion(formData: FormData) {
    "use server"

    const eid = formData.get("exam_id")
    const qid = formData.get("question_id")
    if (typeof eid !== "string" || typeof qid !== "string") return

    const serverSupabase = await createClient()
    await serverSupabase.from("questions").delete().eq("id", qid).eq("exam_id", eid)
    redirect(`/dashboard/instructor/exams/${eid}/questions?success=deleted`)
  }

  async function importQuestions(formData: FormData) {
    "use server"

    const eid = formData.get("exam_id")
    const pastedRaw = formData.get("pasted_questions")
    const pasted = typeof pastedRaw === "string" ? pastedRaw.trim() : ""
    const file = formData.get("file")

    if (typeof eid !== "string" || !eid) {
      redirect("/dashboard/instructor/exams?error=import")
    }

    let imported
    if (pasted) {
      try {
        imported = parseQuestionImportString(pasted)
      } catch {
        redirect(`/dashboard/instructor/exams/${eid}/questions?error=import-parse`)
      }
    } else if (file instanceof File && file.size > 0) {
      try {
        imported = await parseQuestionImportFile(file)
      } catch {
        redirect(`/dashboard/instructor/exams/${eid}/questions?error=import-parse`)
      }
    } else {
      redirect(`/dashboard/instructor/exams/${eid}/questions?error=import`)
    }

    const serverSupabase = await createClient()
    const { data: last } = await serverSupabase
      .from("questions")
      .select("sort_order")
      .eq("exam_id", eid)
      .order("sort_order", { ascending: false })
      .limit(1)

    let sortOrder = last?.[0]?.sort_order != null ? last[0].sort_order + 1 : 1
    const rows = imported
      .filter((item) => item.question_text.trim() && item.options.length >= 2)
      .map((item) => ({
        exam_id: eid,
        question_text: item.question_text.trim(),
        question_type: "multiple_choice",
        options: item.options,
        correct_answer: item.options.includes(item.correct_answer) ? item.correct_answer : item.options[0],
        sort_order: sortOrder++,
      }))

    if (rows.length === 0) redirect(`/dashboard/instructor/exams/${eid}/questions?error=import-empty`)

    const { error } = await serverSupabase.from("questions").insert(rows)
    if (error) redirect(`/dashboard/instructor/exams/${eid}/questions?error=import-db`)
    redirect(`/dashboard/instructor/exams/${eid}/questions?success=imported`)
  }

  return (
    <main className="min-h-svh bg-[#f5f5f7] text-[#1d1d1f]">
      <section className="mx-auto max-w-[1180px] px-5 py-8 lg:px-8">
        <header className="rounded-2xl bg-white p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.04]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button asChild variant="ghost" className="rounded-xl text-[#007aff] hover:bg-[#e8f2ff] hover:text-[#007aff]">
              <Link href="/dashboard/instructor/exams">
                <ArrowLeft className="h-5 w-5" aria-hidden />
                Back
              </Link>
            </Button>
            <Button asChild className="rounded-xl bg-[#007aff] text-white hover:bg-[#005bd3]">
              <Link href={`/dashboard/instructor/exams?edit=${examId}`}>
                <Edit3 className="h-4 w-4" aria-hidden />
                Edit
              </Link>
            </Button>
          </div>

          <h1 className="mt-5 text-[34px] font-bold tracking-tight">{exam.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm font-medium text-[#727680]">
            {program?.name ? <span className="rounded-full bg-[#e8f2ff] px-3 py-1 text-[#007aff]">{program.name}</span> : null}
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="h-4 w-4" aria-hidden />
              {exam.duration_minutes} min
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileQuestion className="h-4 w-4" aria-hidden />
              {qList.length} questions
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileText className="h-4 w-4" aria-hidden />
              {attemptCount ?? 0} attempts
            </span>
            <span className={exam.is_published ? "rounded-full bg-[#e8f8ee] px-3 py-1 text-[#34c759]" : "rounded-full bg-black/[0.06] px-3 py-1 text-[#86868b]"}>
              {exam.is_published ? "Active" : "Inactive"}
            </span>
          </div>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#86868b]">{exam.description ?? "No description provided."}</p>
        </header>

        <section className="mt-6 rounded-2xl bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.04]">
          <div className="border-b border-black/[0.06] px-6 py-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[24px] font-bold tracking-tight">Questions</h2>
              <Button asChild className="h-11 rounded-xl bg-[#007aff] text-white hover:bg-[#005bd3]">
                <a href="#add-question">
                  <Plus className="h-4 w-4" aria-hidden />
                  Add one question
                </a>
              </Button>
            </div>
            <div className="mt-5">
              <ImportQuestionsForm examId={examId} importAction={importQuestions} />
            </div>
          </div>

          {questionsError ? (
            <p className="mx-6 mt-5 rounded-xl bg-[#ffebe9] px-4 py-3 text-sm font-medium text-[#ff3b30]">Could not load questions.</p>
          ) : null}

          {qList.length === 0 ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center p-8 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[#f5f5f7]">
                <FileQuestion className="h-10 w-10 text-[#c7c7cc]" aria-hidden />
              </div>
              <h3 className="mt-5 text-2xl font-bold">No Questions Yet</h3>
              <p className="mt-2 text-sm text-[#86868b]">Start building your exam by adding or importing questions.</p>
            </div>
          ) : (
            <div className="space-y-4 p-6">
              {qList.map((question, index) => {
                const options = parseOptions(question.options)
                const correct = parseCorrect(question.correct_answer)
                return (
                  <article key={question.id} className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.03)]">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex min-w-0 gap-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e8f2ff] text-sm font-bold text-[#007aff]">
                          {index + 1}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold leading-relaxed">{question.question_text}</p>
                          <div className="mt-4 grid gap-2">
                            {options.map((option, optionIndex) => {
                              const isCorrect = option.trim().toLowerCase() === correct.trim().toLowerCase()
                              return (
                                <div
                                  key={`${question.id}-${optionIndex}`}
                                  className={
                                    "flex items-center gap-3 rounded-xl px-3 py-3 text-sm " +
                                    (isCorrect ? "bg-[#e8f8ee] text-[#1d1d1f] ring-1 ring-[#34c759]/20" : "bg-[#f5f5f7] text-[#1d1d1f]")
                                  }
                                >
                                  <span className={isCorrect ? "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#34c759] text-xs font-bold text-white" : "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold"}>
                                    {optionLetter(optionIndex)}
                                  </span>
                                  <span className="min-w-0 flex-1">{option}</span>
                                  {isCorrect ? <Check className="h-4 w-4 shrink-0 text-[#34c759]" aria-hidden /> : null}
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      </div>
                      <form action={deleteQuestion}>
                        <input type="hidden" name="exam_id" value={examId} />
                        <input type="hidden" name="question_id" value={question.id} />
                        <Button type="submit" variant="ghost" size="icon" className="rounded-xl text-[#ff3b30] hover:bg-[#ffe9e7] hover:text-[#ff3b30]">
                          <Trash2 className="h-5 w-5" aria-hidden />
                        </Button>
                      </form>
                    </div>
                  </article>
                )
              })}
            </div>
          )}

          <div id="add-question" className="scroll-mt-6 border-t border-black/[0.06] bg-[#fafafa] p-6">
            <h3 className="text-lg font-bold">Add multiple-choice question</h3>
            <form action={addQuestion} className="mt-4 space-y-4">
              <input type="hidden" name="exam_id" value={examId} />
              <textarea
                name="question_text"
                required
                rows={3}
                placeholder="Enter your question here..."
                className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/10"
              />
              <div className="grid gap-3 md:grid-cols-2">
                {[0, 1, 2, 3].map((index) => (
                  <label key={index} className="flex items-center gap-3 rounded-xl bg-white px-3 py-3 ring-1 ring-black/10">
                    <input type="radio" name="correct_index" value={String(index)} defaultChecked={index === 0} />
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f5f5f7] text-sm font-bold">
                      {optionLetter(index)}
                    </span>
                    <input
                      name={`option_${index}`}
                      placeholder={`Choice ${optionLetter(index)}`}
                      className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                    />
                  </label>
                ))}
              </div>
              <Button type="submit" className="h-11 rounded-xl bg-[#34c759] px-6 text-white hover:bg-[#2db04a]">
                <Check className="h-4 w-4" aria-hidden />
                Save question
              </Button>
            </form>
          </div>
        </section>
      </section>
    </main>
  )
}
