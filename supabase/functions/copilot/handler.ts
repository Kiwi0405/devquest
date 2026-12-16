import {
  buildPrompt, deltaFrom, inputSize, providerFromEnv, providerRequest, RETRYABLE_STATUS, sseParser, upstreamMessage, validateRequest,
} from './core.ts'

/** Everything the handler needs from the outside world, injected so it can be tested without Deno or the network. */
export interface Deps {
  env(name: string): string | undefined
  /** Resolves a bearer token to a user id (anonymous users included), or null. */
  getUserId(token: string): Promise<string | null>
  reserve(args: {
    user: string; mode: string; contextKind: string; contextId: string | null; provider: string; model: string; inputChars: number
    dailyLimit: number; minuteLimit: number; globalDailyLimit: number
  }): Promise<{ allowed: boolean; reason?: 'daily' | 'burst' | 'global'; id?: number; used: number; limit: number }>
  finish(id: number, status: 'ok' | 'error', outputChars: number): Promise<void>
  fetch: typeof fetch
}

const CORS = {
  'Access-Control-Allow-Origin': '*', // auth is a bearer token (no cookies), so any origin may call; limits are per user
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const MAX_BODY_BYTES = 256_000
/** How long one model may take to start answering before the next model is tried. */
const ATTEMPT_TIMEOUT_MS = 20_000

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

const int = (v: string | undefined, fallback: number, min: number, max: number) => {
  const n = Number(v)
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback
}

const LIMIT_MESSAGES = {
  daily: "You've used today's Copilot requests. They refill over the next 24 hours. Keep going, you've got this.",
  burst: 'Copilot needs a short breather. Try again in a minute.',
  global: "DevQuest's free AI quota for today is used up. Copilot will be back tomorrow.",
} as const

export async function handle(req: Request, deps: Deps): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed', message: 'Use POST.' })

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const userId = token ? await deps.getUserId(token).catch(() => null) : null
  if (!userId) return json(401, { error: 'unauthorized', message: 'Sign-in is required to use Copilot.' })

  const raw = await req.text()
  if (raw.length > MAX_BODY_BYTES) return json(413, { error: 'too_large', message: 'This request is too large for Copilot.' })
  let body: unknown
  try { body = JSON.parse(raw) } catch { return json(400, { error: 'bad_request', message: 'The request must be JSON.' }) }
  const v = validateRequest(body)
  if (!v.ok) return json(400, { error: 'bad_request', message: v.error })
  const request = v.value

  const provider = providerFromEnv(deps.env)
  if (!provider) return json(503, { error: 'not_configured', message: "Copilot isn't connected to an AI service yet." })

  const slot = await deps.reserve({
    user: userId, mode: request.mode, contextKind: request.context.kind, contextId: request.context.id ?? null,
    provider: provider.id, model: provider.model, inputChars: inputSize(request),
    dailyLimit: int(deps.env('COPILOT_DAILY_LIMIT'), 30, 1, 1000),
    minuteLimit: int(deps.env('COPILOT_MINUTE_LIMIT'), 6, 1, 60),
    globalDailyLimit: int(deps.env('COPILOT_GLOBAL_DAILY_LIMIT'), 800, 1, 1_000_000),
  })
  if (!slot.allowed || slot.id === undefined) {
    const reason = slot.reason ?? 'daily'
    return json(429, { error: 'rate_limited', reason, message: LIMIT_MESSAGES[reason], used: slot.used, limit: slot.limit })
  }
  const slotId = slot.id

  // Try each model in turn: free tiers are often briefly overloaded or rate-limited for one model but not another.
  // The timeout covers only the wait for the answer to start; once it streams, it may take as long as it needs.
  const prompt = buildPrompt(request)
  let upstream: (Response & { body: ReadableStream<Uint8Array> }) | null = null
  let lastStatus: number | undefined
  for (const model of provider.models) {
    const { url, init } = providerRequest({ ...provider, model }, prompt)
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), ATTEMPT_TIMEOUT_MS)
    let res: Response
    try {
      res = await deps.fetch(url, { ...init, signal: ctrl.signal })
    } catch {
      lastStatus = undefined // unreachable or too slow: try the next model
      continue
    } finally {
      clearTimeout(timer)
    }
    if (res.ok && res.body) { upstream = res as Response & { body: ReadableStream<Uint8Array> }; break }
    await res.body?.cancel().catch(() => {})
    lastStatus = res.status
    if (!RETRYABLE_STATUS.has(res.status)) break // e.g. a rejected key: another model won't help
  }
  if (!upstream) {
    await deps.finish(slotId, 'error', 0).catch(() => {})
    return lastStatus === undefined
      ? json(502, { error: 'upstream', message: "Copilot couldn't reach the AI service. Try again in a moment." })
      : json(502, { error: 'upstream', status: lastStatus, message: upstreamMessage(lastStatus) })
  }

  // re-stream the provider's SSE as DevQuest's own, provider-independent events
  const encoder = new TextEncoder()
  const reader = upstream.body.pipeThrough(new TextDecoderStream()).getReader()
  let outChars = 0
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: Record<string, unknown>) => {
        try { controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`)) } catch { /* the learner stopped the answer */ }
      }
      const parser = sseParser((data) => {
        const text = deltaFrom(provider.id, data)
        if (text) { outChars += text.length; send({ type: 'delta', text }) }
      })
      let status: 'ok' | 'error' = 'ok'
      try {
        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          parser.push(value)
        }
        parser.push('\n\n')
        if (!outChars) { status = 'error'; send({ type: 'error', message: 'The AI returned an empty answer. Try asking another way.' }) }
        else send({ type: 'done', used: slot.used, limit: slot.limit })
      } catch {
        status = 'error'
        send({ type: 'error', message: 'The answer was cut off. Try again.' })
      } finally {
        await deps.finish(slotId, status, outChars).catch(() => {})
        try { controller.close() } catch { /* the learner stopped the answer */ }
      }
    },
    cancel() { reader.cancel().catch(() => {}) },
  })
  return new Response(stream, { headers: { ...CORS, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } })
}
