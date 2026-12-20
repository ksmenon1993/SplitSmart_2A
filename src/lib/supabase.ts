import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  throw new Error('Copy .env.example to .env.local and fill in the Supabase values.')
}

export const supabase = createClient<Database>(url, key)

/** Turns a Supabase error into something worth showing to a person. */
export function errorMessage(error: unknown): string {
  const { code, message } = (error ?? {}) as { code?: string; message?: string }
  if (code === '23505') return 'That name is already in this group.'
  return message || 'Something went wrong. Please try again.'
}
