import Link from "next/link"
import { redirect } from "next/navigation"
import type { ReactNode } from "react"
import {
  Edit3,
  KeyRound,
  Mail,
  Plus,
  Search,
  Shield,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react"

import { AdminSidebar } from "@/components/dashboard/admin-sidebar"
import { Button } from "@/components/ui/button"
import { createAdminClient, createIsolatedAuthClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"

type ManageUsersPageProps = {
  searchParams: Promise<{
    q?: string
    role?: "all" | "reviewee" | "instructor"
    create?: string
    edit?: string
    confirmDelete?: string
    success?: string
    error?: string
  }>
}

type ProfileRow = {
  id: string
  email: string | null
  first_name: string | null
  last_name: string | null
  role: string
  created_at: string
}

function displayName(profile: Pick<ProfileRow, "first_name" | "last_name" | "id">) {
  return [profile.first_name, profile.last_name].filter(Boolean).join(" ") || `User ${profile.id.slice(0, 8)}`
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value))
}

function roleBadgeClass(role: string) {
  return role === "instructor"
    ? "bg-[#fff1dc] text-[#ff9500]"
    : "bg-[#e8f8ee] text-[#34c759]"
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

function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-wide text-[#86868b]">{label}</span>
      {children}
    </label>
  )
}

function UserForm({
  action,
  user,
  submitLabel,
}: {
  action: (formData: FormData) => Promise<void>
  user?: ProfileRow
  submitLabel: string
}) {
  return (
    <form action={action} className="max-h-[calc(92svh-73px)] overflow-y-auto px-6 py-6">
      {user ? <input type="hidden" name="user_id" value={user.id} /> : null}
      <div className="space-y-5">
        {!user ? (
          <Field label="Email">
            <input
              type="email"
              name="email"
              required
              placeholder="student@example.com"
              className="mt-2 h-11 w-full rounded-xl border border-black/10 bg-white px-4 text-[15px] outline-none transition focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/10"
            />
          </Field>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First Name">
            <input
              name="first_name"
              defaultValue={user?.first_name ?? ""}
              placeholder="First name"
              className="mt-2 h-11 w-full rounded-xl border border-black/10 bg-white px-4 text-[15px] outline-none transition focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/10"
            />
          </Field>
          <Field label="Last Name">
            <input
              name="last_name"
              defaultValue={user?.last_name ?? ""}
              placeholder="Last name"
              className="mt-2 h-11 w-full rounded-xl border border-black/10 bg-white px-4 text-[15px] outline-none transition focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/10"
            />
          </Field>
        </div>

        <Field label="Role">
          <select
            name="role"
            defaultValue={user?.role === "instructor" ? "instructor" : "reviewee"}
            className="mt-2 h-11 w-full rounded-xl border border-black/10 bg-white px-4 text-[15px] outline-none transition focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/10"
          >
            <option value="reviewee">Reviewee</option>
            <option value="instructor">Instructor</option>
          </select>
        </Field>

        {!user ? (
          <Field label="Temporary Password">
            <div className="relative mt-2">
              <KeyRound className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868b]" aria-hidden />
              <input
                type="text"
                name="password"
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                className="h-11 w-full rounded-xl border border-black/10 bg-white px-11 text-[15px] outline-none transition focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/10"
              />
            </div>
          </Field>
        ) : null}
      </div>

      <footer className="mt-7 flex gap-3 border-t border-black/[0.06] pt-5">
        <Button asChild type="button" variant="secondary" className="h-11 flex-1 rounded-xl bg-black/[0.04] text-[#1d1d1f] hover:bg-black/[0.08]">
          <Link href="/dashboard/instructor/users">Cancel</Link>
        </Button>
        <Button type="submit" className="h-11 flex-1 rounded-xl bg-[#007aff] text-white hover:bg-[#005bd3]">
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

  if (userError || !user) redirect("/auth/login")

  const { data: profile } = await supabase.from("profiles").select("first_name, last_name, role").eq("id", user.id).maybeSingle()
  if (profile?.role !== "instructor") redirect("/dashboard/reviewee")

  return { supabase, user, profile }
}

export default async function ManageUsersPage({ searchParams }: ManageUsersPageProps) {
  const params = await searchParams
  const query = params.q?.trim() ?? ""
  const roleFilter = params.role ?? "all"

  const { supabase, user, profile } = await requireInstructor()

  async function createUser(formData: FormData) {
    "use server"

    await requireInstructor()

    const email = formData.get("email")
    const password = formData.get("password")
    const firstName = formData.get("first_name")
    const lastName = formData.get("last_name")
    const role = formData.get("role")

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof firstName !== "string" ||
      typeof lastName !== "string" ||
      typeof role !== "string" ||
      !email.trim() ||
      password.length < 6 ||
      !["reviewee", "instructor"].includes(role)
    ) {
      redirect("/dashboard/instructor/users?create=1&error=invalid")
    }

    const authClient = createIsolatedAuthClient()
    const { error } = await authClient.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          role,
        },
      },
    })

    if (error) redirect(`/dashboard/instructor/users?create=1&error=${encodeURIComponent(error.message)}`)
    redirect("/dashboard/instructor/users?success=created")
  }

  async function updateUser(formData: FormData) {
    "use server"

    const { supabase: serverSupabase } = await requireInstructor()
    const userId = formData.get("user_id")
    const firstName = formData.get("first_name")
    const lastName = formData.get("last_name")
    const role = formData.get("role")

    if (
      typeof userId !== "string" ||
      typeof firstName !== "string" ||
      typeof lastName !== "string" ||
      typeof role !== "string" ||
      !userId ||
      !["reviewee", "instructor"].includes(role)
    ) {
      redirect("/dashboard/instructor/users?error=invalid")
    }

    const { error } = await serverSupabase
      .from("profiles")
      .update({
        first_name: firstName.trim() || null,
        last_name: lastName.trim() || null,
        role,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (error) redirect(`/dashboard/instructor/users?edit=${userId}&error=update`)
    redirect("/dashboard/instructor/users?success=updated")
  }

  async function deleteUser(formData: FormData) {
    "use server"

    const { supabase: serverSupabase, user: currentUser } = await requireInstructor()
    const userId = formData.get("user_id")

    if (typeof userId !== "string" || !userId || userId === currentUser.id) {
      redirect("/dashboard/instructor/users?error=delete-self")
    }

    const adminClient = createAdminClient()
    if (adminClient) {
      const { error } = await adminClient.auth.admin.deleteUser(userId)
      if (error) redirect("/dashboard/instructor/users?error=delete")
      redirect("/dashboard/instructor/users?success=deleted")
    }

    const { error } = await serverSupabase.rpc("delete_managed_user", { target_user_id: userId })
    if (error) redirect("/dashboard/instructor/users?error=delete-policy")
    redirect("/dashboard/instructor/users?success=deleted")
  }

  let usersQuery = supabase
    .from("profiles")
    .select("id, email, first_name, last_name, role, created_at")
    .order("created_at", { ascending: false })

  if (roleFilter !== "all") usersQuery = usersQuery.eq("role", roleFilter)
  if (query) usersQuery = usersQuery.or(`email.ilike.%${query}%,first_name.ilike.%${query}%,last_name.ilike.%${query}%`)

  const [{ data: users, error: usersError }, { data: attempts }] = await Promise.all([
    usersQuery,
    supabase.from("attempts").select("user_id, status"),
  ])

  const attemptMap = (attempts ?? []).reduce((map, attempt) => {
    map.set(attempt.user_id, (map.get(attempt.user_id) ?? 0) + 1)
    return map
  }, new Map<string, number>())

  const userRows = (users ?? []) as ProfileRow[]
  const reviewees = userRows.filter((row) => row.role !== "instructor").length
  const instructors = userRows.filter((row) => row.role === "instructor").length
  const displayAdminName = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || user.email?.split("@")[0] || "Admin User"
  const editTarget = userRows.find((row) => row.id === params.edit)
  const deleteTarget = userRows.find((row) => row.id === params.confirmDelete)
  const baseHref = "/dashboard/instructor/users"
  const roleTabs = [
    { value: "all", label: "All Users", count: userRows.length },
    { value: "reviewee", label: "Reviewees", count: reviewees },
    { value: "instructor", label: "Instructors", count: instructors },
  ]

  const successMessages: Record<string, string> = {
    created: "User account created. Give the temporary password to the user.",
    updated: "User profile updated.",
    deleted: "User account deleted.",
  }
  const errorMessages: Record<string, string> = {
    invalid: "Please complete all required fields correctly.",
    update: "Unable to update the user. Check if the instructor profile update policy is applied.",
    delete: "Unable to delete the user account.",
    "delete-policy": "Unable to delete. Apply the latest user CRUD SQL migration or add SUPABASE_SERVICE_ROLE_KEY.",
    "delete-self": "You cannot delete the account you are currently using.",
  }

  return (
    <main className="min-h-svh bg-[#f6f6f8] text-[#111217]">
      <div className="flex min-h-svh">
        <AdminSidebar active="users" displayName={displayAdminName} />

        <section className="min-w-0 flex-1 px-6 py-10 sm:px-10 lg:px-[150px]">
          <div className="mx-auto max-w-[1440px]">
            <header className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-[34px] font-bold leading-none tracking-tight">Manage Users</h1>
                <p className="mt-4 text-sm text-[#737680]">Create, edit, search, and remove reviewee or instructor accounts.</p>
              </div>
              <Button asChild className="h-12 rounded-xl bg-[#007aff] px-6 text-[15px] font-semibold text-white hover:bg-[#005bd3]">
                <Link href="/dashboard/instructor/users?create=1">
                  <Plus className="h-5 w-5" aria-hidden />
                  Create User
                </Link>
              </Button>
            </header>

            {params.success && successMessages[params.success] ? (
              <p className="mt-6 rounded-xl bg-[#e8f8ee] px-4 py-3 text-sm font-bold text-[#1f9f45]">{successMessages[params.success]}</p>
            ) : null}
            {params.error ? (
              <p className="mt-6 rounded-xl bg-[#ffebe9] px-4 py-3 text-sm font-bold text-[#ff3b30]">
                {errorMessages[params.error] ?? decodeURIComponent(params.error)}
              </p>
            ) : null}

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {[
                { label: "Total Users", value: userRows.length, icon: Users, color: "bg-[#e7f2ff] text-[#007aff]" },
                { label: "Reviewees", value: reviewees, icon: UserRound, color: "bg-[#e8f8ee] text-[#34c759]" },
                { label: "Instructors", value: instructors, icon: Shield, color: "bg-[#fff1dc] text-[#ff9500]" },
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

            <form className="mt-8 flex flex-col gap-4 xl:flex-row">
              <div className="relative min-w-0 flex-1">
                <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#86868b]" aria-hidden />
                <input
                  type="text"
                  name="q"
                  defaultValue={query}
                  placeholder="Search users by name or email..."
                  className="h-12 w-full rounded-xl border border-black/[0.06] bg-white px-12 text-[15px] outline-none transition focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/10"
                />
              </div>
              <select
                name="role"
                defaultValue={roleFilter}
                className="h-12 rounded-xl border border-black/[0.06] bg-white px-4 text-[15px] outline-none transition focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/10"
              >
                <option value="all">All Roles</option>
                <option value="reviewee">Reviewee</option>
                <option value="instructor">Instructor</option>
              </select>
              <Button type="submit" variant="secondary" className="h-12 rounded-xl bg-white px-6 text-[#1d1d1f] hover:bg-[#eeeeef]">
                Filter
              </Button>
            </form>

            <div className="mt-5 flex gap-3 overflow-x-auto pb-1">
              {roleTabs.map((tab) => (
                <Link
                  key={tab.value}
                  href={`/dashboard/instructor/users?role=${tab.value}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
                  className={"inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition " + activeClass(roleFilter === tab.value)}
                >
                  <span>{tab.label}</span>
                  <span className={roleFilter === tab.value ? "rounded-full bg-white/20 px-2 py-0.5 text-xs" : "rounded-full bg-black/[0.06] px-2 py-0.5 text-xs"}>
                    {tab.count}
                  </span>
                </Link>
              ))}
            </div>

            <section className="mt-6 overflow-hidden rounded-2xl bg-white shadow-[0_10px_24px_rgba(15,23,42,0.06)] ring-1 ring-black/[0.03]">
              <div className="grid grid-cols-[1fr_140px_120px_150px] gap-4 border-b border-black/[0.06] px-6 py-4 text-xs font-bold uppercase text-[#86868b] max-lg:hidden">
                <span>User</span>
                <span>Role</span>
                <span>Attempts</span>
                <span className="text-right">Actions</span>
              </div>

              {usersError ? (
                <p className="m-6 rounded-xl bg-[#ffebe9] px-4 py-3 text-sm font-medium text-[#ff3b30]">
                  Unable to load users. Apply the latest profile email and instructor read policy migrations.
                </p>
              ) : null}

              <div className="divide-y divide-black/[0.06]">
                {userRows.map((row) => (
                  <article key={row.id} className="grid gap-4 px-6 py-5 lg:grid-cols-[1fr_140px_120px_150px] lg:items-center">
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e5e5ea]">
                        <UserRound className="h-5 w-5" aria-hidden />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-bold">{displayName(row)}</p>
                        <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-[#737680]">
                          <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden />
                          {row.email ?? row.id}
                        </p>
                        <p className="mt-1 text-xs text-[#a0a3aa]">Joined {formatDate(row.created_at)}</p>
                      </div>
                    </div>
                    <span className={`w-fit rounded-full px-3 py-1 text-xs font-bold capitalize ${roleBadgeClass(row.role)}`}>{row.role}</span>
                    <p className="text-sm text-[#737680]">{attemptMap.get(row.id) ?? 0} attempts</p>
                    <div className="flex gap-2 lg:justify-end">
                      <Button asChild variant="secondary" size="icon" className="h-10 w-10 rounded-xl bg-[#e8f2ff] text-[#007aff] hover:bg-[#dcecff]">
                        <Link href={`/dashboard/instructor/users?edit=${row.id}`} aria-label={`Edit ${displayName(row)}`}>
                          <Edit3 className="h-4 w-4" aria-hidden />
                        </Link>
                      </Button>
                      <Button
                        asChild
                        variant="secondary"
                        size="icon"
                        className="h-10 w-10 rounded-xl bg-[#ffe9e7] text-[#ff3b30] hover:bg-[#ffdedb] disabled:opacity-40"
                      >
                        <Link href={row.id === user.id ? "/dashboard/instructor/users?error=delete-self" : `/dashboard/instructor/users?confirmDelete=${row.id}`} aria-label={`Delete ${displayName(row)}`}>
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </Link>
                      </Button>
                    </div>
                  </article>
                ))}
              </div>

              {userRows.length === 0 && !usersError ? (
                <p className="px-6 py-10 text-center text-sm text-[#737680]">No users found.</p>
              ) : null}
            </section>
          </div>
        </section>
      </div>

      {params.create === "1" ? (
        <ModalShell title="Create User" closeHref={baseHref}>
          <UserForm action={createUser} submitLabel="Create" />
        </ModalShell>
      ) : null}

      {editTarget ? (
        <ModalShell title="Edit User" closeHref={baseHref}>
          <UserForm action={updateUser} user={editTarget} submitLabel="Update" />
        </ModalShell>
      ) : null}

      {deleteTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-5 backdrop-blur-md">
          <section className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-[0_24px_70px_rgba(0,0,0,0.22)]">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#ffe9e7]">
              <Trash2 className="h-8 w-8 text-[#ff3b30]" aria-hidden />
            </div>
            <h2 className="mt-5 text-xl font-bold">Delete User?</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#86868b]">
              Are you sure you want to delete <strong className="text-[#1d1d1f]">{displayName(deleteTarget)}</strong>? This removes the Auth account and related profile data.
            </p>
            <div className="mt-7 flex gap-3">
              <Button asChild variant="secondary" className="h-11 flex-1 rounded-xl bg-black/[0.04] text-[#1d1d1f] hover:bg-black/[0.08]">
                <Link href={baseHref}>Cancel</Link>
              </Button>
              <form action={deleteUser} className="flex-1">
                <input type="hidden" name="user_id" value={deleteTarget.id} />
                <Button type="submit" className="h-11 w-full rounded-xl bg-[#ff3b30] text-white hover:bg-[#d70015]">
                  Delete
                </Button>
              </form>
            </div>
          </section>
        </div>
      ) : null}
    </main>
  )
}
