/**
 * DEVQUEST COPILOT client: browser → Supabase Edge Function `copilot` → LLM. The AI key never reaches the browser.
 * Identity is a Supabase anonymous session, created the first time a learner asks Copilot something (so limits are per learner).
 * supabase-js is loaded on demand so it never enters the main bundle.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { sseEvents } from './sse'

export type CopilotMode = 'explain' | 'debug' | 'review' | 'hint' | 'chat'

export interface CopilotContext {
  kind: 'mission' | 'boss' | 'arena'
  id?: string
  title?: string
  instructions?: string
  checks?: { label: string; passed: boolean; detail?: string }[]
  console?: string[]
  files: { html: string; css: string; js?: string }
}

export interface ChatTurn { role: 'user' | 'assistant'; content: string }

export type CopilotErrorCode =
  | 'not_built' // this build has no Supabase settings
  | 'auth_disabled' // anonymous sign-ins are switched off in the project
  | 'auth' // any other sign-in failure
  | 'not_configured' // no AI key saved in the function's secrets yet
  | 'rate_limited'
  | 'upstream'
  | 'network'
  | 'bad_request'
  | 'stream' // the answer broke off mid-way

export class CopilotError extends Error {
  code: CopilotErrorCode
  constructor(code: CopilotErrorCode, message: string) {
    super(message)
    this.code = code
  }
}

export interface Usage { used: number; limit: number }

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined

export const copilotAvailableInBuild = Boolean(URL_ && KEY)

let client: Promise<SupabaseClient> | null = null
function supabase(): Promise<SupabaseClient> {
  if (!URL_ || !KEY) return Promise.reject(new CopilotError('not_built', "Copilot isn't set up in this build of DevQuest."))
  client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true } }))
  return client
}

/** The learner's access token, signing in anonymously the first time. */
async function accessToken(): Promise<string> {
  const sb = await supabase()
  const { data } = await sb.auth.getSession()
  if (data.session) return data.session.access_token
  const { data: signed, error } = await sb.auth.signInAnonymously()
  if (error || !signed.session) {
    const msg = error?.message ?? ''
    if (/anonymous/i.test(msg) && /disabled/i.test(msg)) {
      throw new CopilotError('auth_disabled', "Copilot needs guest sign-in, which isn't switched on for DevQuest yet.")
    }
    if (error?.status === 429) throw new CopilotError('auth', 'Too many sign-ins from this network right now. Try again in a while.')
    throw new CopilotError('auth', "Copilot couldn't start a session. Check your connection and try again.")
  }
  return signed.session.access_token
}

export interface AskOptions {
  mode: CopilotMode
  context: CopilotContext
  messages: ChatTurn[]
  signal?: AbortSignal
  onDelta(text: string): void
  /** Override for tests. */
  fetchImpl?: typeof fetch
  token?: () => Promise<string>
  endpoint?: string
}

/** Streams one Copilot answer. Resolves with the learner's usage when the answer is complete. */
export async function askCopilot(o: AskOptions): Promise<Usage | null> {
  const doFetch = o.fetchImpl ?? fetch
  const token = await (o.token ?? accessToken)()
  const endpoint = o.endpoint ?? `${URL_}/functions/v1/copilot`
  let res: Response
  try {
    res = await doFetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(KEY ? { apikey: KEY } : {}) },
      body: JSON.stringify({ mode: o.mode, context: o.context, messages: o.messages }),
      signal: o.signal,
    })
  } catch (e) {
    if (o.signal?.aborted) throw e
    throw new CopilotError('network', "Couldn't reach Copilot. Check your connection and try again.")
  }

  if (!res.ok || !res.body) {
    let body: { error?: string; message?: string } = {}
    try { body = await res.json() } catch { /* not JSON */ }
    const code: CopilotErrorCode =
      body.error === 'not_configured' ? 'not_configured'
      : body.error === 'rate_limited' || res.status === 429 ? 'rate_limited'
      : body.error === 'bad_request' || res.status === 400 || res.status === 413 ? 'bad_request'
      : res.status === 401 ? 'auth'
      : 'upstream'
    if (code === 'auth') await (await supabase().catch(() => null))?.auth.signOut().catch(() => {}) // a stale session: start fresh next time
    throw new CopilotError(code, body.message ?? 'Copilot had a problem. Try again in a moment.')
  }

  let usage: Usage | null = null
  let finished = false
  for await (const ev of sseEvents(res.body)) {
    let data: { type?: string; text?: string; message?: string; used?: number; limit?: number }
    try { data = JSON.parse(ev) } catch { continue }
    if (data.type === 'delta' && typeof data.text === 'string') o.onDelta(data.text)
    else if (data.type === 'done') {
      finished = true
      if (typeof data.used === 'number' && typeof data.limit === 'number') usage = { used: data.used, limit: data.limit }
    } else if (data.type === 'error') throw new CopilotError('stream', data.message ?? 'The answer was cut off. Try again.')
  }
  if (!finished) throw new CopilotError('stream', 'The answer was cut off. Try again.')
  return usage
}
