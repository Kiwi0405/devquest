/**
 * The one Supabase client the app uses (accounts, the account-backed save, Copilot). supabase-js is loaded on demand,
 * so it never enters the main bundle and guests who never sign in never download it.
 * Only the project URL and the publishable key reach the browser; both are public by design and access is enforced by RLS.
 */
import type { SupabaseClient } from '@supabase/supabase-js'

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined

export const SUPABASE_URL = URL_
export const SUPABASE_KEY = KEY

/** False in builds without Supabase settings (e.g. the offline preview): the app runs in guest mode only. */
export const supabaseConfigured = Boolean(URL_ && KEY)

/** Where supabase-js keeps the session in localStorage. Fixed so the app can read it synchronously at start-up. */
export const AUTH_STORAGE_KEY = 'devquest-auth'

let client: Promise<SupabaseClient> | null = null
export function getSupabase(): Promise<SupabaseClient> {
  if (!URL_ || !KEY) return Promise.reject(new Error('Accounts are not set up in this build of DevQuest.'))
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: AUTH_STORAGE_KEY } }))
  return client
}

export interface StoredUser { id: string; email: string | null; anonymous: boolean }

/** The signed-in user saved on this device, read without loading supabase-js. Null when there is none or it's unreadable. */
export function storedUser(storage: Pick<Storage, 'getItem'> | null = safeLocalStorage()): StoredUser | null {
  if (!supabaseConfigured || !storage) return null
  try {
    const raw = storage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null
    const user = (JSON.parse(raw) as { user?: { id?: unknown; email?: unknown; is_anonymous?: unknown } }).user
    if (!user || typeof user.id !== 'string') return null
    return { id: user.id, email: typeof user.email === 'string' ? user.email : null, anonymous: user.is_anonymous === true }
  } catch {
    return null
  }
}

/** The page was opened from an email link (confirm sign-up, reset password) that supabase-js must read. */
export function hasAuthRedirect(loc: Pick<Location, 'hash' | 'search'> = window.location): boolean {
  return supabaseConfigured && /(^|[#&?])(access_token|error_description|code)=/.test(loc.hash + '&' + loc.search.replace(/^\?/, '&'))
}

function safeLocalStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
