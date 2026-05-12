import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('YOUR_PROJECT_REF') &&
    !supabaseUrl.includes('your-project-url') &&
    !supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY'),
)

export function createClient() {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured. Please add your credentials to .env.local.')
  }

  return createBrowserClient(
    supabaseUrl,
    supabaseAnonKey,
  )
}
