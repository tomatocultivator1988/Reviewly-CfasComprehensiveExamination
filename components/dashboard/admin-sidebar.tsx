import Image from "next/image"
import Link from "next/link"
import { CheckCircle2, FileText, Home, RefreshCw, Users } from "lucide-react"

import { LogoutButton } from "@/components/auth/logout-button"

type AdminSidebarProps = {
  active: "dashboard" | "exams" | "users" | "scores"
  displayName: string
}

const navItems = [
  { key: "dashboard", label: "Dashboard", href: "/dashboard/instructor", icon: Home },
  { key: "exams", label: "Manage Exams", href: "/dashboard/instructor/exams", icon: FileText },
  { key: "users", label: "Manage Users", href: "/dashboard/instructor/users", icon: Users },
  { key: "scores", label: "View Scores", href: "/dashboard/instructor/scores", icon: CheckCircle2 },
] as const

export function AdminSidebar({ active, displayName }: AdminSidebarProps) {
  return (
    <aside className="hidden w-[266px] shrink-0 flex-col border-r border-[#e7e7eb] bg-white lg:flex">
      <div className="flex min-h-[230px] items-start gap-4 border-b border-[#eeeeF2] px-3 pt-[72px]">
        <Image
          src="/cfas-logo.jpg"
          alt="CFAS Review Hub"
          width={80}
          height={80}
          className="h-20 w-20 rounded-3xl object-cover shadow-[0_10px_20px_rgba(15,23,42,0.22)]"
          priority
        />
        <div className="pt-1">
          <p className="text-2xl font-bold leading-[1.55] tracking-tight">CFAS</p>
          <p className="text-2xl font-bold leading-[1.55] tracking-tight">Review</p>
          <p className="text-2xl font-bold leading-[1.55] tracking-tight">Hub</p>
          <p className="mt-2 text-base text-[#7c7f87]">Admin Panel</p>
        </div>
      </div>

      <nav className="space-y-3 px-4 py-6">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = item.key === active
          return (
            <Link
              key={item.key}
              prefetch={false}
              href={item.href}
              className={
                "flex h-12 items-center gap-4 rounded-xl px-4 text-sm font-bold transition " +
                (isActive ? "bg-[#e6f1ff] text-[#007aff]" : "text-[#7b7e87] hover:bg-[#f2f6fb] hover:text-[#1f2937]")
              }
            >
              <Icon className="h-5 w-5" aria-hidden />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="mt-auto border-t border-[#eeeeF2] p-4">
        <div className="rounded-xl bg-[#f2f2f5] p-4">
          <div className="flex items-center gap-2 text-sm font-bold">
            <RefreshCw className="h-4 w-4 text-[#7b7e87]" aria-hidden />
            Auto-Refresh
          </div>
          <div className="mt-4 flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm text-[#26272c]">
              <span className="h-2 w-2 rounded-full bg-[#34c759]" />
              Active
            </span>
            <span className="rounded-md bg-white px-3 py-1 text-[10px] font-bold text-[#007aff]">Disable</span>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-xl bg-[#f2f2f5] p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e5e5ea]">
            <Users className="h-5 w-5 text-[#202124]" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{displayName}</p>
            <p className="text-xs text-[#7c7f87]">Administrator</p>
          </div>
        </div>

        <LogoutButton
          label="Logout"
          className="mt-3 h-11 w-full rounded-xl bg-[#ffe9e7] text-sm font-bold text-[#ff3b30] hover:bg-[#ffdedb] hover:text-[#ff3b30]"
        />
      </div>
    </aside>
  )
}
