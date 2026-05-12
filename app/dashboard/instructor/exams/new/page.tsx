import Link from "next/link"
import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"

export default async function NewExamPage() {
  const supabase = await createClient()
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    redirect("/auth/login")
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
  if (profile?.role !== "instructor") {
    redirect("/dashboard/reviewee")
  }

  const { data: programs } = await supabase
    .from("programs")
    .select("id, name, code")
    .eq("is_active", true)
    .order("name", { ascending: true })

  async function createExam(formData: FormData) {
    "use server"

    const programId = formData.get("program_id")
    const title = formData.get("title")
    const description = formData.get("description")
    const durationMinutes = Number(formData.get("duration_minutes"))
    const maxAttempts = Number(formData.get("max_attempts_ui"))
    const passingScore = Number(formData.get("passing_score"))
    const isPublished = formData.get("is_published") === "on"

    if (typeof programId !== "string" || typeof title !== "string" || !programId || !title) {
      redirect("/dashboard/instructor/exams/new?error=invalid-input")
    }

    const serverSupabase = await createClient()
    const {
      data: { user: currentUser },
    } = await serverSupabase.auth.getUser()
    if (!currentUser) {
      redirect("/auth/login")
    }

    const { error } = await serverSupabase.from("exams").insert({
      program_id: programId,
      title,
      description: typeof description === "string" && description.length > 0 ? description : null,
      duration_minutes: Number.isFinite(durationMinutes) && durationMinutes > 0 ? durationMinutes : 30,
      max_attempts: Number.isFinite(maxAttempts) && maxAttempts > 0 ? Math.floor(maxAttempts) : 3,
      passing_score: Number.isFinite(passingScore) ? Math.min(100, Math.max(0, passingScore)) : 70,
      is_published: isPublished,
      created_by: currentUser.id,
    })

    if (error) {
      redirect("/dashboard/instructor/exams/new?error=create-failed")
    }

    redirect("/dashboard/instructor/exams")
  }

  return (
    <main className="relative min-h-svh bg-background">
      <div aria-hidden="true" className="absolute inset-0 bg-foreground/30 backdrop-blur-[2px]" />
      <section className="relative z-10 mx-auto flex min-h-svh w-full max-w-3xl items-center px-4 py-8 sm:px-6">
        <div className="w-full rounded-3xl border border-border/70 bg-card shadow-[0_30px_70px_-35px_rgba(0,0,0,0.45)]">
          <div className="flex items-center justify-between border-b border-border/70 px-6 py-5">
            <h1 className="text-3xl font-semibold tracking-tight">Create Exam</h1>
            <Button asChild size="icon" variant="ghost" className="rounded-full">
              <Link href="/dashboard/instructor/exams" aria-label="Close modal">
                <span className="text-xl leading-none">x</span>
              </Link>
            </Button>
          </div>
          <form action={createExam} className="px-6 py-6">
            <div className="space-y-5">
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">Exam title</span>
                <input
                  name="title"
                  required
                  className="mt-2 block h-12 w-full rounded-xl border border-input bg-background px-4 text-sm"
                  placeholder="Enter exam title"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">Category</span>
                <select
                  name="program_id"
                  required
                  className="mt-2 block h-12 w-full rounded-xl border border-input bg-background px-4 text-sm"
                >
                  {(programs ?? []).map((program) => (
                    <option key={program.id} value={program.id}>
                      {program.code} - {program.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">Description</span>
                <textarea
                  name="description"
                  rows={4}
                  className="mt-2 block w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                  placeholder="Enter exam description (optional)"
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">Time limit (minutes)</span>
                  <input
                    type="number"
                    name="duration_minutes"
                    min={1}
                    defaultValue={60}
                    className="mt-2 block h-12 w-full rounded-xl border border-input bg-background px-4 text-sm"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">Max attempts</span>
                  <input
                    type="number"
                    name="max_attempts_ui"
                    min={1}
                    defaultValue={3}
                    className="mt-2 block h-12 w-full rounded-xl border border-input bg-background px-4 text-sm"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">Passing score (%)</span>
                  <input
                    type="number"
                    name="passing_score"
                    min={0}
                    max={100}
                    defaultValue={75}
                    className="mt-2 block h-12 w-full rounded-xl border border-input bg-background px-4 text-sm"
                  />
                </label>
                <label className="flex h-full min-h-12 items-center justify-between rounded-xl border border-input bg-background px-4">
                  <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">Publish now</span>
                  <input type="checkbox" name="is_published" className="h-5 w-5 rounded border-input" />
                </label>
              </div>
            </div>

            <div className="mt-8 flex gap-3 border-t border-border/70 pt-5">
              <Button asChild type="button" variant="secondary" className="h-11 flex-1 rounded-xl">
                <Link href="/dashboard/instructor/exams">Cancel</Link>
              </Button>
              <Button type="submit" className="h-11 flex-1 rounded-xl">
                Create
              </Button>
            </div>
          </form>
        </div>
      </section>
    </main>
  )
}
