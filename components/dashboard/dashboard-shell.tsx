import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowRight } from "lucide-react"

import { LogoutButton } from "@/components/auth/logout-button"
import { Button } from "@/components/ui/button"

type DashboardShellProps = {
  title: string
  subtitle: string
  primaryActionLabel: string
  primaryActionHref: string
  children?: ReactNode
}

export function DashboardShell({
  title,
  subtitle,
  primaryActionLabel,
  primaryActionHref,
  children,
}: DashboardShellProps) {
  return (
    <main className="min-h-svh bg-gradient-to-b from-background via-background to-muted/30">
      <header className="sticky top-0 z-10 border-b border-border/60 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M5 7h14M5 12h10M5 17h7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            Reviewly
          </Link>
          <LogoutButton />
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-lg text-pretty text-base text-muted-foreground">{subtitle}</p>

        <Button asChild size="lg" className="mt-8 h-12 rounded-xl px-8 text-base shadow-sm">
          <Link href={primaryActionHref} className="gap-2">
            {primaryActionLabel}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </Button>

        {children ? <div className="mt-12">{children}</div> : null}

        <p className="mt-14 text-center text-sm text-muted-foreground">
          <Link href="/" className="underline-offset-4 hover:text-foreground hover:underline">
            Back to home
          </Link>
        </p>
      </div>
    </main>
  )
}
