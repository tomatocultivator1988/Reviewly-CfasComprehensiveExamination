import { createClient as createSupabaseClient } from "@supabase/supabase-js"

import { getSupabaseEnv } from "./env"

export function createIsolatedAuthClient() {
  const { supabaseUrl, supabaseAnonKey } = getSupabaseEnv()

  return createSupabaseClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  })
}

export function createAdminClient() {
  const { supabaseUrl } = getSupabaseEnv()
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!serviceRoleKey) return null

  return createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  })
}
