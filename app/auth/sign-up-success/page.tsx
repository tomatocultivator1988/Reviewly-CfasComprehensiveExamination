import Link from "next/link"
import { MailCheck } from "lucide-react"

import { AuthShell } from "@/components/auth/auth-shell"
import { Button } from "@/components/ui/button"

export default function SignUpSuccessPage() {
  return (
    <AuthShell
      title="Check your inbox"
      description="We sent you a confirmation link to verify your email and activate your account."
      footer={
        <>
          Didn&apos;t get the email?{" "}
          <Link href="/auth/sign-up" className="font-medium text-primary hover:underline underline-offset-4">
            Try again
          </Link>
        </>
      }
    >
      <div className="flex flex-col items-center gap-5 py-2 text-center">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <MailCheck className="h-7 w-7" aria-hidden="true" />
        </span>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Once you confirm your email, you can sign in and start preparing right away.
        </p>
        <Button asChild className="h-11 w-full rounded-xl text-sm font-semibold">
          <Link href="/auth/login">Back to sign in</Link>
        </Button>
      </div>
    </AuthShell>
  )
}
