import Link from "next/link"
import { redirect } from "next/navigation"
import type { ReactNode } from "react"
import {
  Clock3,
  Edit3,
  FileQuestion,
  FileText,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react"

import { AdminSidebar } from "@/components/dashboard/admin-sidebar"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"

type ManageExamsPageProps = {
  searchParams: Promise<{
    q?: string
    status?: "all" | "published" | "draft"
    category?: string
    create?: string
    edit?: string
    confirmDelete?: string
    confirmStatus?: string
    success?: string
    error?: string
  }>
}

type ExamRow = {
  id: string
  title: string
  description: string | null
  duration_minutes: number
  max_attempts?: number | null
  passing_score: number
  is_published: boolean
  program_id: string
  programs: { id?: string; name: string; code?: string } | { id?: string; name: string; code?: string }[] | null
}

function getProgram(exam: ExamRow) {
  return Array.isArray(exam.programs) ? exam.programs[0] : exam.programs
}

function normalizeCategory(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}

function activeClass(active: boolean) {
  return active
    ? "bg-[#007aff] text-white shadow-[0_4px_12px_rgba(0,122,255,0.28)]"
    : "border border-black/[0.06] bg-white text-[#777b85] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
}

function ModalShell({
  title,
  closeHref,
  children,
}: {
  title: string
  closeHref: string
  children: ReactNode
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-5 backdrop-blur-md">
      <section className="max-h-[92svh] w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-[0_24px_70px_rgba(0,0,0,0.22)]">
        <header className="flex items-center justify-between border-b border-black/[0.06] px-6 py-5">
          <h2 className="text-[22px] font-semibold tracking-tight text-[#1d1d1f]">{title}</h2>
          <Button asChild variant="ghost" size="icon" className="rounded-full bg-black/[0.04] text-[#86868b] hover:bg-black/[0.08]">
            <Link href={closeHref} aria-label="Close">
              <X className="h-5 w-5" aria-hidden />
            </Link>
          </Button>
        </header>
        {children}
      </section>
    </div>
  )
}

function ExamForm({
  action,
  programs,
  exam,
  submitLabel,
  error,
}: {
  action: (formData: FormData) => Promise<void>
  programs: { id: string; name: string; code: string | null }[]
  exam?: ExamRow
  submitLabel: string
  error?: string
}) {
  const hasPrograms = programs.length > 0

  return (
    <form action={action} className="max-h-[calc(92svh-73px)] overflow-y-auto px-6 py-6">
      {exam ? <input type="hidden" name="exam_id" value={exam.id} /> : null}
      <div className="space-y-5">
        {error ? (
          <p className="rounded-xl bg-[#ffebe9] px-4 py-3 text-sm font-bold text-[#ff3b30]">{error}</p>
        ) : null}

        {!hasPrograms ? (
          <p className="rounded-xl bg-[#fff3df] px-4 py-3 text-sm font-bold text-[#b15f00]">
            No active year categories are available. Add active programs in Supabase before creating an exam.
          </p>
        ) : null}

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-[#86868b]">Exam Title</span>
          <input
            name="title"
            required
            defaultValue={exam?.title ?? ""}
            placeholder="Enter exam title"
            className="mt-2 h-11 w-full rounded-xl border border-black/10 bg-white px-4 text-[15px] outline-none transition focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/10"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-[#86868b]">Category</span>
          <select
            name="program_id"
            required
            defaultValue={exam?.program_id ?? programs[0]?.id}
            disabled={!hasPrograms}
            className="mt-2 h-11 w-full rounded-xl border border-black/10 bg-white px-4 text-[15px] outline-none transition focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/10"
          >
            {hasPrograms ? (
              programs.map((program) => (
                <option key={program.id} value={program.id}>
                  {program.name}
                </option>
              ))
            ) : (
              <option value="">No active categories</option>
            )}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-[#86868b]">Description</span>
          <textarea
            name="description"
            rows={3}
            defaultValue={exam?.description ?? ""}
            placeholder="Enter exam description (optional)"
            className="mt-2 w-full resize-y rounded-xl border border-black/10 bg-white px-4 py-3 text-[15px] outline-none transition focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/10"
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#86868b]">Time Limit (minutes)</span>
            <input
              type="number"
              name="duration_minutes"
              min={1}
              required
              defaultValue={exam?.duration_minutes ?? 60}
              className="mt-2 h-11 w-full rounded-xl border border-black/10 bg-white px-4 text-[15px] outline-none transition focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/10"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#86868b]">Max Attempts</span>
            <input
              type="number"
              name="max_attempts_ui"
              min={1}
              defaultValue={Number(exam?.max_attempts ?? 3)}
              className="mt-2 h-11 w-full rounded-xl border border-black/10 bg-white px-4 text-[15px] outline-none transition focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/10"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#86868b]">Passing Score (%)</span>
            <input
              type="number"
              name="passing_score"
              min={0}
              max={100}
              defaultValue={Number(exam?.passing_score ?? 75)}
              className="mt-2 h-11 w-full rounded-xl border border-black/10 bg-white px-4 text-[15px] outline-none transition focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/10"
            />
          </label>
          <label className="mt-6 flex h-11 cursor-pointer items-center justify-between rounded-xl bg-black/[0.03] px-4">
            <span className="text-[15px] text-[#1d1d1f]">Randomize Questions</span>
            <input type="checkbox" name="randomize_questions_ui" className="h-5 w-5 accent-[#34c759]" />
          </label>
        </div>

        <label className="flex h-11 cursor-pointer items-center justify-between rounded-xl bg-black/[0.03] px-4">
          <span className="text-[15px] text-[#1d1d1f]">Active / Published</span>
          <input
            type="checkbox"
            name="is_published"
            defaultChecked={exam?.is_published ?? true}
            className="h-5 w-5 accent-[#34c759]"
          />
        </label>
      </div>

      <footer className="mt-7 flex gap-3 border-t border-black/[0.06] pt-5">
        <Button asChild type="button" variant="secondary" className="h-11 flex-1 rounded-xl bg-black/[0.04] text-[#1d1d1f] hover:bg-black/[0.08]">
          <Link href="/dashboard/instructor/exams">Cancel</Link>
        </Button>
        <Button type="submit" disabled={!hasPrograms} className="h-11 flex-1 rounded-xl bg-[#007aff] text-white hover:bg-[#005bd3]">
          {submitLabel}
        </Button>
      </footer>
    </form>
  )
}

async function requireInstructor() {
  const supabase = await createClient()
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    redirect("/auth/login")
  }

  const { data: profile } = await supabase.from("profiles").select("first_name, last_name, role").eq("id", user.id).maybeSingle()
  if (profile?.role !== "instructor") {
    redirect("/dashboard/reviewee")
  }

  return { supabase, user, profile }
}

function formatActionError(error: { message?: string } | null) {
  const message = error?.message?.trim()
  return encodeURIComponent(message || "Unable to save the exam.")
}

function getDisplayError(error: string) {
  const errorMessages: Record<string, string> = {
    invalid: "Please complete the required exam fields.",
    "no-programs": "No active year categories are available. Add active programs in Supabase before creating an exam.",
  }
  const decoded = decodeURIComponent(error)
  const lower = decoded.toLowerCase()

  if (errorMessages[error]) return errorMessages[error]
  if (lower.includes("row-level security") || lower.includes("permission denied")) {
    return "Supabase is blocking exam changes. Run the latest SQL setup/migrations so instructors can manage exams."
  }

  return decoded
}

export default async function ManageExamsPage({ searchParams }: ManageExamsPageProps) {
  const params = await searchParams
  const query = params.q?.trim() ?? ""
  const status = params.status ?? "all"
  const category = params.category ?? "all"

  const { supabase, user, profile } = await requireInstructor()

  async function createExam(formData: FormData) {
    "use server"

    const { supabase: serverSupabase, user: currentUser } = await requireInstructor()
    const programId = formData.get("program_id")
    const title = formData.get("title")
    const description = formData.get("description")
    const durationMinutes = Number(formData.get("duration_minutes"))
    const maxAttempts = Number(formData.get("max_attempts_ui"))
    const passingScore = Number(formData.get("passing_score"))

    if (typeof programId !== "string" || typeof title !== "string" || !programId || !title.trim()) {
      redirect("/dashboard/instructor/exams?create=1&error=invalid")
    }

    const { error } = await serverSupabase.from("exams").insert({
      program_id: programId,
      title: title.trim(),
      description: typeof description === "string" && description.trim() ? description.trim() : null,
      duration_minutes: Number.isFinite(durationMinutes) && durationMinutes > 0 ? durationMinutes : 60,
      max_attempts: Number.isFinite(maxAttempts) && maxAttempts > 0 ? Math.floor(maxAttempts) : 3,
      passing_score: Number.isFinite(passingScore) ? Math.min(100, Math.max(0, passingScore)) : 75,
      is_published: formData.get("is_published") === "on",
      created_by: currentUser.id,
    })

    if (error) {
      console.error("Create exam failed:", error)
      redirect(`/dashboard/instructor/exams?create=1&error=${formatActionError(error)}`)
    }
    redirect("/dashboard/instructor/exams?success=created")
  }

  async function updateExam(formData: FormData) {
    "use server"

    const { supabase: serverSupabase } = await requireInstructor()
    const examId = formData.get("exam_id")
    const programId = formData.get("program_id")
    const title = formData.get("title")
    const description = formData.get("description")
    const durationMinutes = Number(formData.get("duration_minutes"))
    const maxAttempts = Number(formData.get("max_attempts_ui"))
    const passingScore = Number(formData.get("passing_score"))

    if (typeof examId !== "string" || typeof programId !== "string" || typeof title !== "string" || !examId || !programId || !title.trim()) {
      redirect("/dashboard/instructor/exams?error=invalid")
    }

    const { error } = await serverSupabase
      .from("exams")
      .update({
        program_id: programId,
        title: title.trim(),
        description: typeof description === "string" && description.trim() ? description.trim() : null,
        duration_minutes: Number.isFinite(durationMinutes) && durationMinutes > 0 ? durationMinutes : 60,
        max_attempts: Number.isFinite(maxAttempts) && maxAttempts > 0 ? Math.floor(maxAttempts) : 3,
        passing_score: Number.isFinite(passingScore) ? Math.min(100, Math.max(0, passingScore)) : 75,
        is_published: formData.get("is_published") === "on",
        updated_at: new Date().toISOString(),
      })
      .eq("id", examId)

    if (error) {
      console.error("Update exam failed:", error)
      redirect(`/dashboard/instructor/exams?edit=${examId}&error=${formatActionError(error)}`)
    }
    redirect("/dashboard/instructor/exams?success=updated")
  }

  async function toggleExamStatus(formData: FormData) {
    "use server"

    const { supabase: serverSupabase } = await requireInstructor()
    const examId = formData.get("exam_id")
    const nextStatus = formData.get("next_status") === "published"
    if (typeof examId !== "string" || !examId) return

    const { error } = await serverSupabase
      .from("exams")
      .update({ is_published: nextStatus, updated_at: new Date().toISOString() })
      .eq("id", examId)

    if (error) {
      console.error("Toggle exam status failed:", error)
      redirect(`/dashboard/instructor/exams?error=${formatActionError(error)}`)
    }
    redirect("/dashboard/instructor/exams?success=status")
  }

  async function deleteExam(formData: FormData) {
    "use server"

    const { supabase: serverSupabase } = await requireInstructor()
    const examId = formData.get("exam_id")
    if (typeof examId !== "string" || !examId) return

    const { error } = await serverSupabase.from("exams").delete().eq("id", examId)
    if (error) {
      console.error("Delete exam failed:", error)
      redirect(`/dashboard/instructor/exams?error=${formatActionError(error)}`)
    }
    redirect("/dashboard/instructor/exams?success=deleted")
  }

  let examsQuery = supabase
    .from("exams")
    .select("id, title, description, duration_minutes, max_attempts, passing_score, is_published, program_id, programs(id, name, code)")
    .order("created_at", { ascending: false })

  if (query) examsQuery = examsQuery.or(`title.ilike.%${query}%,description.ilike.%${query}%`)
  if (status === "published") examsQuery = examsQuery.eq("is_published", true)
  if (status === "draft") examsQuery = examsQuery.eq("is_published", false)

  const [{ data: exams, error: examsError }, { data: programs }] = await Promise.all([
    examsQuery,
    supabase.from("programs").select("id, name, code").eq("is_active", true).order("name", { ascending: true }),
  ])

  const allExams = ((exams ?? []) as ExamRow[]).filter((exam) => {
    if (category === "all") return true
    return normalizeCategory(getProgram(exam)?.name ?? "uncategorized") === category
  })
  const examIds = allExams.map((exam) => exam.id)

  let questionCountMap = new Map<string, number>()
  let attemptCountMap = new Map<string, number>()

  if (examIds.length > 0) {
    const [{ data: questions }, { data: attempts }] = await Promise.all([
      supabase.from("questions").select("exam_id").in("exam_id", examIds),
      supabase.from("attempts").select("exam_id").in("exam_id", examIds),
    ])

    questionCountMap = (questions ?? []).reduce((map, row) => {
      map.set(row.exam_id, (map.get(row.exam_id) ?? 0) + 1)
      return map
    }, new Map<string, number>())

    attemptCountMap = (attempts ?? []).reduce((map, row) => {
      map.set(row.exam_id, (map.get(row.exam_id) ?? 0) + 1)
      return map
    }, new Map<string, number>())
  }

  const programList = (programs ?? []) as { id: string; name: string; code: string | null }[]
  const categoryTabs = [
    { value: "all", label: "All Exams", count: (exams ?? []).length },
    ...programList.map((program) => ({
      value: normalizeCategory(program.name),
      label: program.name,
      count: ((exams ?? []) as ExamRow[]).filter((exam) => getProgram(exam)?.name === program.name).length,
    })),
  ]
  const displayName = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || user.email?.split("@")[0] || "Admin User"
  const editExam = allExams.find((exam) => exam.id === params.edit) ?? ((exams ?? []) as ExamRow[]).find((exam) => exam.id === params.edit)
  const deleteTarget = ((exams ?? []) as ExamRow[]).find((exam) => exam.id === params.confirmDelete)
  const statusTarget = ((exams ?? []) as ExamRow[]).find((exam) => exam.id === params.confirmStatus)
  const baseHref = "/dashboard/instructor/exams"
  const displayError = params.error ? getDisplayError(params.error) : null
  const successMessages: Record<string, string> = {
    created: "Exam created.",
    updated: "Exam updated.",
    status: "Exam status updated.",
    deleted: "Exam deleted.",
  }

  return (
    <main className="min-h-svh bg-[#f6f6f8] text-[#111217]">
      <div className="flex min-h-svh">
        <AdminSidebar active="exams" displayName={displayName} />

        <section className="min-w-0 flex-1 px-6 py-10 sm:px-10 lg:px-[150px]">
          <div className="mx-auto max-w-[1440px]">
            <header className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-[34px] font-bold leading-none tracking-tight">Manage Exams</h1>
                <p className="mt-4 text-sm text-[#737680]">
                  {allExams.length} of {(exams ?? []).length} Exams
                </p>
              </div>
              <Button asChild className="h-12 rounded-xl bg-[#007aff] px-6 text-[15px] font-semibold text-white hover:bg-[#005bd3]">
                <Link href="/dashboard/instructor/exams?create=1">
                  <Plus className="h-5 w-5" aria-hidden />
                  Create Exam
                </Link>
              </Button>
            </header>

            {params.success && successMessages[params.success] ? (
              <p className="mt-6 rounded-xl bg-[#e8f8ee] px-4 py-3 text-sm font-bold text-[#1f9f45]">{successMessages[params.success]}</p>
            ) : null}
            {displayError && !params.create && !params.edit ? (
              <p className="mt-6 rounded-xl bg-[#ffebe9] px-4 py-3 text-sm font-bold text-[#ff3b30]">{displayError}</p>
            ) : null}

            <form className="mt-5 flex flex-col gap-4 xl:flex-row">
              <input type="hidden" name="category" value={category} />
              <div className="relative min-w-0 flex-1">
                <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#86868b]" aria-hidden />
                <input
                  type="text"
                  name="q"
                  defaultValue={query}
                  placeholder="Search exams by title or description..."
                  className="h-12 w-full rounded-xl border border-black/[0.06] bg-white px-12 text-[15px] outline-none transition focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/10"
                />
              </div>
              <select
                name="status"
                defaultValue={status}
                className="h-12 rounded-xl border border-black/[0.06] bg-white px-4 text-[15px] outline-none transition focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/10"
              >
                <option value="all">All Status</option>
                <option value="published">Active</option>
                <option value="draft">Inactive</option>
              </select>
              <Button type="submit" variant="secondary" className="h-12 rounded-xl bg-white px-6 text-[#1d1d1f] hover:bg-[#eeeeef]">
                Filter
              </Button>
            </form>

            <div className="mt-5 flex gap-3 overflow-x-auto pb-1">
              {categoryTabs.map((tab) => (
                <Link
                  key={tab.value}
                  href={`/dashboard/instructor/exams?category=${tab.value}${query ? `&q=${encodeURIComponent(query)}` : ""}${status !== "all" ? `&status=${status}` : ""}`}
                  className={
                    "inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition " +
                    activeClass(category === tab.value)
                  }
                >
                  <span>{tab.label}</span>
                  <span className={category === tab.value ? "rounded-full bg-white/20 px-2 py-0.5 text-xs" : "rounded-full bg-black/[0.06] px-2 py-0.5 text-xs"}>
                    {tab.count}
                  </span>
                </Link>
              ))}
            </div>

            {examsError ? (
              <p className="mt-6 rounded-xl bg-[#ffebe9] px-4 py-3 text-sm font-medium text-[#ff3b30]">Failed to load exams.</p>
            ) : null}

            {allExams.length === 0 ? (
              <div className="mt-12 flex min-h-[360px] flex-col items-center justify-center rounded-2xl bg-white p-8 text-center shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
                <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[#f5f5f7] to-[#e8e8ed]">
                  <FileText className="h-10 w-10 text-[#1d1d1f]" aria-hidden />
                </div>
                <h2 className="mt-6 text-2xl font-bold">No Exams Yet</h2>
                <p className="mt-2 text-sm text-[#86868b]">Create your first exam to get started with assessments.</p>
                <Button asChild className="mt-6 h-12 rounded-xl bg-[#007aff] px-6 text-white hover:bg-[#005bd3]">
                  <Link href="/dashboard/instructor/exams?create=1">
                    <Plus className="h-5 w-5" aria-hidden />
                    Create First Exam
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {allExams.map((exam, index) => {
                  const program = getProgram(exam)
                  const questionCount = questionCountMap.get(exam.id) ?? 0
                  const attemptCount = attemptCountMap.get(exam.id) ?? 0
                  return (
                    <article
                      key={exam.id}
                      className="group relative overflow-hidden rounded-2xl border border-black/[0.04] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition hover:-translate-y-1 hover:shadow-[0_12px_32px_rgba(0,0,0,0.10)]"
                      style={{ animationDelay: `${index * 80}ms` }}
                    >
                      <div className="p-5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#f5f5f7] to-[#e8e8ed] transition group-hover:rotate-3 group-hover:scale-105">
                            <FileText className="h-5 w-5 text-[#1d1d1f]" aria-hidden />
                          </div>
                          <span
                            className={
                              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold " +
                              (exam.is_published ? "bg-[#e8f8ee] text-[#34c759]" : "bg-black/[0.06] text-[#86868b]")
                            }
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${exam.is_published ? "bg-[#34c759]" : "bg-[#86868b]"}`} />
                            {exam.is_published ? "Active" : "Inactive"}
                          </span>
                        </div>

                        <h2 className="mt-4 line-clamp-2 text-[17px] font-semibold leading-snug tracking-tight">{exam.title}</h2>
                        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[#86868b]">
                          {exam.description ?? "No description provided"}
                        </p>

                        <div className="mt-4 space-y-2 text-[13px] font-medium text-[#86868b]">
                          <p className="line-clamp-1">{program?.name ?? "Uncategorized"}</p>
                          <p className="flex items-center gap-2">
                            <Clock3 className="h-4 w-4" aria-hidden />
                            {exam.duration_minutes} min
                          </p>
                          <p className="flex items-center gap-2">
                            <FileQuestion className="h-4 w-4" aria-hidden />
                            {questionCount} questions
                          </p>
                          <p className="flex items-center gap-2">
                            <RefreshCw className="h-4 w-4" aria-hidden />
                            {attemptCount} attempts used
                            <span className="text-[#c7c7cc]">•</span>
                            {Number(exam.max_attempts ?? 3)} max
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 border-t border-black/[0.06] bg-[#fafafa] p-3">
                        <Button asChild className="h-10 rounded-xl bg-[#e8f2ff] text-[#007aff] hover:bg-[#dcecff]">
                          <Link href={`/dashboard/instructor/exams/${exam.id}/questions`}>
                            <FileQuestion className="h-4 w-4" aria-hidden />
                            Questions
                          </Link>
                        </Button>
                        <Button asChild variant="secondary" className="h-10 rounded-xl bg-white text-[#1d1d1f] hover:bg-[#f1f1f3]">
                          <Link href={`/dashboard/instructor/exams?edit=${exam.id}`}>
                            <Edit3 className="h-4 w-4" aria-hidden />
                            Edit
                          </Link>
                        </Button>
                        <Button asChild variant="secondary" className={exam.is_published ? "h-10 rounded-xl bg-[#fff3df] text-[#ff9500] hover:bg-[#ffe8c2]" : "h-10 rounded-xl bg-[#e8f8ee] text-[#34c759] hover:bg-[#dcf3e4]"}>
                          <Link href={`/dashboard/instructor/exams?confirmStatus=${exam.id}`}>
                            <PlayCircle className="h-4 w-4" aria-hidden />
                            {exam.is_published ? "Deactivate" : "Activate"}
                          </Link>
                        </Button>
                        <Button asChild variant="secondary" className="h-10 rounded-xl bg-[#ffe9e7] text-[#ff3b30] hover:bg-[#ffdedb]">
                          <Link href={`/dashboard/instructor/exams?confirmDelete=${exam.id}`}>
                            <Trash2 className="h-4 w-4" aria-hidden />
                            Delete
                          </Link>
                        </Button>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {params.create === "1" ? (
        <ModalShell title="Create Exam" closeHref={baseHref}>
          <ExamForm action={createExam} programs={programList} submitLabel="Create" error={displayError ?? undefined} />
        </ModalShell>
      ) : null}

      {editExam ? (
        <ModalShell title="Edit Exam" closeHref={baseHref}>
          <ExamForm action={updateExam} programs={programList} exam={editExam} submitLabel="Update" error={displayError ?? undefined} />
        </ModalShell>
      ) : null}

      {deleteTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-5 backdrop-blur-md">
          <section className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-[0_24px_70px_rgba(0,0,0,0.22)]">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#ffe9e7]">
              <Trash2 className="h-8 w-8 text-[#ff3b30]" aria-hidden />
            </div>
            <h2 className="mt-5 text-xl font-bold">Delete Exam?</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#86868b]">
              Are you sure you want to delete <strong className="text-[#1d1d1f]">&quot;{deleteTarget.title}&quot;</strong>? This action cannot be undone.
            </p>
            <div className="mt-7 flex gap-3">
              <Button asChild variant="secondary" className="h-11 flex-1 rounded-xl bg-black/[0.04] text-[#1d1d1f] hover:bg-black/[0.08]">
                <Link href={baseHref}>Cancel</Link>
              </Button>
              <form action={deleteExam} className="flex-1">
                <input type="hidden" name="exam_id" value={deleteTarget.id} />
                <Button type="submit" className="h-11 w-full rounded-xl bg-[#ff3b30] text-white hover:bg-[#d70015]">
                  Delete
                </Button>
              </form>
            </div>
          </section>
        </div>
      ) : null}

      {statusTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-5 backdrop-blur-md">
          <section className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-[0_24px_70px_rgba(0,0,0,0.22)]">
            <div className={statusTarget.is_published ? "mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#fff3df]" : "mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#e8f8ee]"}>
              <PlayCircle className={statusTarget.is_published ? "h-8 w-8 text-[#ff9500]" : "h-8 w-8 text-[#34c759]"} aria-hidden />
            </div>
            <h2 className="mt-5 text-xl font-bold">{statusTarget.is_published ? "Deactivate Exam?" : "Activate Exam?"}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#86868b]">
              {statusTarget.is_published
                ? "Reviewees will no longer be able to see or take this exam."
                : "All reviewees will be able to see and take this exam."}
            </p>
            <div className="mt-7 flex gap-3">
              <Button asChild variant="secondary" className="h-11 flex-1 rounded-xl bg-black/[0.04] text-[#1d1d1f] hover:bg-black/[0.08]">
                <Link href={baseHref}>Cancel</Link>
              </Button>
              <form action={toggleExamStatus} className="flex-1">
                <input type="hidden" name="exam_id" value={statusTarget.id} />
                <input type="hidden" name="next_status" value={statusTarget.is_published ? "draft" : "published"} />
                <Button type="submit" className={statusTarget.is_published ? "h-11 w-full rounded-xl bg-[#ff9500] text-white hover:bg-[#e68600]" : "h-11 w-full rounded-xl bg-[#34c759] text-white hover:bg-[#2db04a]"}>
                  {statusTarget.is_published ? "Deactivate" : "Activate"}
                </Button>
              </form>
            </div>
          </section>
        </div>
      ) : null}
    </main>
  )
}
