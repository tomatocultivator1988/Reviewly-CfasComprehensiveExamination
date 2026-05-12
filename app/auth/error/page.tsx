import Link from "next/link"
import { AlertCircle } from "lucide-react"

import { AuthShell } from "@/components/auth/auth-shell"
import { Button } from "@/components/ui/button"

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const params = await searchParams

  return (
    <AuthShell
      title="Something went wrong"
      description={params?.error ? `Code: ${params.error}` : "We couldn't complete that request."}
      footer={
        <>
          Need help?{" "}
          <Link href="/" className="font-medium text-primary hover:underline underline-offset-4">
            Go home
          </Link>
        </>
      }
    >
      <div className="flex flex-col items-center gap-5 py-2 text-center">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertCircle className="h-7 w-7" aria-hidden="true" />
        </span>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Please try again. If the problem persists, contact your review center administrator.
        </p>
        <Button asChild className="h-11 w-full rounded-xl text-sm font-semibold">
          <Link href="/auth/login">Back to sign in</Link>
        </Button>
      </div>
    </AuthShell>
  )
}
