import Link from "next/link"
import type { ReactNode } from "react"

type AuthShellProps = {
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
}

export function AuthShell({ title, description, children, footer }: AuthShellProps) {
  return (
    <div className="relative flex min-h-svh w-full flex-col bg-background">
      {/* ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 mx-auto h-[420px] max-w-3xl rounded-full bg-primary/15 blur-3xl"
      />

      <header className="mx-auto w-full max-w-md px-6 pt-8">
        <Link href="/" className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-flex h-8 w-8 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[inset_0_-2px_0_0_rgba(0,0,0,0.08),0_6px_16px_-6px_rgba(0,122,255,0.55)]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M5 7h14M5 12h10M5 17h7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="text-base font-semibold tracking-tight text-foreground">Reviewly</span>
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="rounded-3xl border border-border/60 bg-card p-7 shadow-[0_1px_0_0_rgba(255,255,255,0.6)_inset,0_24px_48px_-30px_rgba(15,23,42,0.25)] sm:p-8">
            <div className="flex flex-col gap-1.5">
              <h1 className="text-balance text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
              {description ? (
                <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{description}</p>
              ) : null}
            </div>
            <div className="mt-6">{children}</div>
          </div>
          {footer ? <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div> : null}
        </div>
      </main>
    </div>
  )
}
