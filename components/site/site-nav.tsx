"use client"

import Link from "next/link"
import { useState } from "react"
import { Menu, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const navLinks = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#roles", label: "For your team" },
  { href: "#pricing", label: "Pricing" },
]

export function SiteNav() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 w-full">
      <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
        <div
          className={cn(
            "flex items-center justify-between gap-4 rounded-full border border-border/60 bg-background/70 px-4 py-2.5 backdrop-blur-xl",
            "shadow-[0_1px_0_0_rgba(0,0,0,0.02),0_8px_24px_-12px_rgba(15,23,42,0.12)]",
          )}
        >
          <Link href="/" className="flex items-center gap-2">
            <Logo />
            <span className="text-base font-semibold tracking-tight text-foreground">Reviewly</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <Button asChild variant="ghost" size="sm" className="rounded-full">
              <Link href="/auth/login">Sign in</Link>
            </Button>
            <Button asChild size="sm" className="rounded-full">
              <Link href="/auth/sign-up">Get started</Link>
            </Button>
          </div>

          <button
            type="button"
            aria-label="Toggle menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-foreground hover:bg-muted md:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {open && (
          <div className="mt-2 rounded-3xl border border-border/60 bg-background/90 p-2 backdrop-blur-xl md:hidden">
            <nav className="flex flex-col">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="rounded-2xl px-4 py-3 text-sm font-medium text-foreground hover:bg-muted"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <div className="mt-2 flex flex-col gap-2 border-t border-border/60 pt-2">
              <Button asChild variant="ghost" className="w-full justify-center rounded-2xl">
                <Link href="/auth/login" onClick={() => setOpen(false)}>
                  Sign in
                </Link>
              </Button>
              <Button asChild className="w-full justify-center rounded-2xl">
                <Link href="/auth/sign-up" onClick={() => setOpen(false)}>
                  Get started
                </Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}

function Logo() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-8 w-8 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[inset_0_-2px_0_0_rgba(0,0,0,0.08),0_6px_16px_-6px_rgba(0,122,255,0.55)]"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4">
        <path d="M5 7h14M5 12h10M5 17h7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}
