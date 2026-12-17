import type { SupabaseClient } from '@supabase/supabase-js'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { LocalRepository } from '@/data/localRepository'
import type { Repository } from '@/data/repository'
import { SupabaseRepository } from '@/data/supabaseRepository'
import { getSupabase, hasAuthRedirect, storedUser, supabaseConfigured } from '@/lib/supabase'

/**
 * Who is playing. A guest's save lives on this device (LocalRepository). A signed-in member's save lives in their
 * DevQuest account (SupabaseRepository): Supabase is the source of truth and XP is awarded server-side.
 * supabase-js is loaded only when an account session exists or the learner signs in.
 */
export type AccountStatus = 'guest' | 'connecting' | 'member' | 'error'

export interface AccountUser { id: string; email: string | null }

interface AccountState {
  /** Accounts exist in this build (Supabase URL and key were provided). */
  configured: boolean
  status: AccountStatus
  user: AccountUser | null
  error: string | null
  /** The page was opened from a password-reset email: the learner should set a new password now. */
  recovering: boolean
  repository: Repository | null
  /** The save on this device (the guest save), e.g. to import it into a new account. */
  deviceSave: LocalRepository
  /** 'signed-in', or 'confirm' when the project requires email confirmation first. */
  signUp(email: string, password: string): Promise<'signed-in' | 'confirm'>
  signIn(email: string, password: string): Promise<void>
  signOut(): Promise<void>
  sendPasswordReset(email: string): Promise<void>
  updatePassword(password: string): Promise<void>
  retry(): void
  continueAsGuest(): void
}

const Ctx = createContext<AccountState | null>(null)

export class AccountError extends Error {}

export function AccountProvider({ deviceSave, children }: { deviceSave: LocalRepository; children: ReactNode }) {
  const initial = storedUser()
  const needsClient = supabaseConfigured && ((initial !== null && !initial.anonymous) || hasAuthRedirect())
  const [status, setStatus] = useState<AccountStatus>(needsClient ? 'connecting' : 'guest')
  const [user, setUser] = useState<AccountUser | null>(null)
  const [client, setClient] = useState<SupabaseClient | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [recovering, setRecovering] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const subscribed = useRef(false)

  /** Loads supabase-js once and follows sign-in, sign-out and token events from then on. */
  const connect = useCallback(async (): Promise<SupabaseClient> => {
    const sb = await getSupabase()
    if (!subscribed.current) {
      subscribed.current = true
      sb.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY') setRecovering(true)
        const u = session?.user
        if (u && !u.is_anonymous) {
          setUser((prev) => (prev?.id === u.id && prev.email === (u.email ?? null) ? prev : { id: u.id, email: u.email ?? null }))
          setStatus('member')
        } else if (event === 'SIGNED_OUT' || (u && u.is_anonymous)) {
          setUser(null)
          setStatus('guest')
        }
      })
      setClient(sb)
    }
    return sb
  }, [])

  useEffect(() => {
    if (!needsClient && attempt === 0) return
    let cancelled = false
    ;(async () => {
      try {
        const sb = await connect()
        const { data, error: e } = await sb.auth.getSession()
        if (cancelled) return
        if (e) throw e
        const u = data.session?.user
        if (u && !u.is_anonymous) {
          setUser({ id: u.id, email: u.email ?? null })
          setStatus('member')
        } else {
          setStatus('guest')
        }
      } catch (err) {
        if (cancelled) return
        setError(err instanceof Error && /fetch|network/i.test(err.message)
          ? "Couldn't reach DevQuest's server to open your account."
          : 'Your account session could not be restored.')
        setStatus('error')
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs at start-up and on retry
  }, [attempt])

  const repository = useMemo<Repository | null>(() => {
    if (status === 'guest') return deviceSave
    if (status === 'member' && client && user) return new SupabaseRepository(client, user.id)
    return null
  }, [status, client, user, deviceSave])

  const value = useMemo<AccountState>(() => ({
    configured: supabaseConfigured, status, user, error, recovering, repository, deviceSave,
    async signUp(email, password) {
      const sb = await connect()
      const { data, error: e } = await sb.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: redirectUrl() } })
      if (e) throw new AccountError(authMessage(e))
      if (!data.session) return 'confirm'
      return 'signed-in'
    },
    async signIn(email, password) {
      const sb = await connect()
      const { error: e } = await sb.auth.signInWithPassword({ email: email.trim(), password })
      if (e) throw new AccountError(authMessage(e))
    },
    async signOut() {
      const sb = await connect()
      // local scope: ends this device's session even when offline
      const { error: e } = await sb.auth.signOut({ scope: 'local' })
      if (e) throw new AccountError(authMessage(e))
      setRecovering(false)
      setUser(null)
      setStatus('guest')
    },
    async sendPasswordReset(email) {
      const sb = await connect()
      const { error: e } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: redirectUrl() })
      if (e) throw new AccountError(authMessage(e))
    },
    async updatePassword(password) {
      const sb = await connect()
      const { error: e } = await sb.auth.updateUser({ password })
      if (e) throw new AccountError(authMessage(e))
      setRecovering(false)
    },
    retry() {
      setError(null)
      setStatus('connecting')
      setAttempt((n) => n + 1)
    },
    continueAsGuest() {
      setError(null)
      setStatus('guest')
    },
  }), [status, user, error, recovering, repository, deviceSave, connect])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAccount(): AccountState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAccount must be used inside <AccountProvider>')
  return ctx
}

function redirectUrl(): string {
  return new URL(import.meta.env.BASE_URL || '/', window.location.origin).href
}

export const PASSWORD_MIN = 8

/** Supabase Auth errors, in words a learner can act on. */
export function authMessage(e: { message?: string; status?: number; code?: string }): string {
  const m = e.message ?? ''
  if (e.code === 'invalid_credentials' || /invalid login credentials/i.test(m)) return 'That email and password don\'t match an account.'
  if (e.code === 'email_not_confirmed' || /email not confirmed/i.test(m)) return 'Confirm your email first: open the link we sent you, then sign in.'
  if (e.code === 'user_already_exists' || /already registered/i.test(m)) return 'An account with this email already exists. Sign in instead.'
  if (e.code === 'weak_password' || /password should/i.test(m)) return `Choose a stronger password: at least ${PASSWORD_MIN} characters, not a common one.`
  if (e.code === 'same_password') return 'Your new password must be different from the old one.'
  if (e.code === 'email_address_invalid' || /invalid.*email|email.*invalid/i.test(m)) return 'That email address doesn\'t look right.'
  if (e.code === 'signup_disabled' || /signups not allowed/i.test(m)) return 'New sign-ups are switched off for DevQuest right now.'
  if (e.code === 'over_email_send_rate_limit' || /email rate limit/i.test(m)) return 'Too many emails were sent recently. Wait a little and try again.'
  if (e.status === 429 || /rate limit/i.test(m)) return 'Too many attempts. Wait a minute and try again.'
  if (/fetch|network/i.test(m)) return "Couldn't reach DevQuest's server. Check your connection."
  return m || 'Something went wrong. Try again.'
}
