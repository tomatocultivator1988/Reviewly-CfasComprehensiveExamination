"use client"

import { useRouter } from "next/navigation"
import { LogOut } from "lucide-react"

import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"

type LogoutButtonProps = {
  className?: string
  label?: string
}

export function LogoutButton({ className, label = "Sign out" }: LogoutButtonProps) {
  const router = useRouter()

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/auth/login")
    router.refresh()
  }

  return (
    <Button onClick={handleLogout} variant="ghost" size="sm" className={className ?? "rounded-full"}>
      <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
      {label}
    </Button>
  )
}
