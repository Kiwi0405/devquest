import { describe, expect, it, vi } from 'vitest'
import { splitAnswer } from './answer'
import { askCopilot, CopilotError, type AskOptions } from './api'
import { sseEvents } from './sse'

const enc = new TextEncoder()
function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  return new ReadableStream({ start(c) { for (const ch of chunks) c.enqueue(enc.encode(ch)); c.close() } })
}
async function collect(body: ReadableStream<Uint8Array>) {
  const out: string[] = []
  for await (const d of sseEvents(body)) out.push(d)
  return out
}
const sse = (events: object[]) => events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join('')

describe('sseEvents', () => {
  it('yields data payloads across arbitrary chunk splits and CRLF', async () => {
    const raw = 'data: one\r\n\r\ndata: t' + 'wo\r' + '\n\r\n: comment\n\ndata: a\ndata: b\n\n'
    const chunks = raw.split('').reduce<string[]>((acc, ch, i) => (i % 3 ? (acc[acc.length - 1] += ch, acc) : [...acc, ch]), [])
    expect(await collect(streamOf(chunks))).toEqual(['one', 'two', 'a\nb'])
  })

  it('keeps a final event without a trailing blank line', async () => {
    expect(await collect(streamOf(['data: last']))).toEqual(['last'])
  })

  it('decodes multi-byte characters split between chunks', async () => {
    const bytes = enc.encode('data: héllo 🚀\n\n')
    const body = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(bytes.slice(0, 8)); c.enqueue(bytes.slice(8, 15)); c.enqueue(bytes.slice(15)); c.close() } })
    expect(await collect(body)).toEqual(['héllo 🚀'])
  })
})

describe('splitAnswer', () => {
  it('separates prose and fenced code, and turns headings into bold lines', () => {
    expect(splitAnswer('## Why\nThe `h1` is missing.\n```html\n<h1>Hi</h1>\n```\nThen run it.')).toEqual([
      { kind: 'text', text: '**Why**\nThe `h1` is missing.' },
      { kind: 'code', lang: 'html', code: '<h1>Hi</h1>', open: false },
      { kind: 'text', text: 'Then run it.' },
    ])
  })

  it('treats an unclosed fence (mid-stream) as an open code block', () => {
    expect(splitAnswer('Try:\n```js\nconst a = 1')).toEqual([
      { kind: 'text', text: 'Try:' },
      { kind: 'code', lang: 'js', code: 'const a = 1', open: true },
    ])
  })

  it('normalises * bullets to the lesson Markdown list syntax', () => {
    expect(splitAnswer('* one\n* two')).toEqual([{ kind: 'text', text: '- one\n- two' }])
  })
})

describe('askCopilot', () => {
  const base = (fetchImpl: typeof fetch, extra: Partial<AskOptions> = {}): AskOptions => ({
    mode: 'debug',
    context: { kind: 'mission', id: 'm1:0', files: { html: '<p>', css: '' } },
    messages: [],
    onDelta: () => {},
    fetchImpl,
    token: async () => 'tok',
    endpoint: 'https://example.test/functions/v1/copilot',
    ...extra,
  })

  it('sends the bearer token and body, streams deltas and returns usage', async () => {
    const fetchImpl = vi.fn(async () => new Response(streamOf([sse([{ type: 'delta', text: 'Hel' }, { type: 'delta', text: 'lo' }, { type: 'done', used: 3, limit: 30 }])]), { status: 200 }))
    const deltas: string[] = []
    const usage = await askCopilot(base(fetchImpl as unknown as typeof fetch, { onDelta: (t) => deltas.push(t) }))
    expect(deltas.join('')).toBe('Hello')
    expect(usage).toEqual({ used: 3, limit: 30 })
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://example.test/functions/v1/copilot')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok')
    expect(JSON.parse(init.body as string)).toMatchObject({ mode: 'debug', context: { kind: 'mission', id: 'm1:0' }, messages: [] })
  })

  it.each([
    [503, { error: 'not_configured', message: 'no key' }, 'not_configured'],
    [429, { error: 'rate_limited', message: 'slow down' }, 'rate_limited'],
    [400, { error: 'bad_request', message: 'bad' }, 'bad_request'],
    [502, { error: 'upstream', message: 'quota' }, 'upstream'],
  ])('maps HTTP %i to a %s error with the server message', async (status, body, code) => {
    const fetchImpl = async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
    const err = await askCopilot(base(fetchImpl as typeof fetch)).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(CopilotError)
    expect((err as CopilotError).code).toBe(code)
    expect((err as CopilotError).message).toBe(body.message)
  })

  it('reports a network failure', async () => {
    const err = await askCopilot(base((async () => { throw new TypeError('Failed to fetch') }) as typeof fetch)).catch((e: unknown) => e)
    expect((err as CopilotError).code).toBe('network')
  })

  it('throws on an error event and on a stream that ends without done', async () => {
    const withError = async () => new Response(streamOf([sse([{ type: 'delta', text: 'x' }, { type: 'error', message: 'cut' }])]))
    expect(await askCopilot(base(withError as typeof fetch)).catch((e: CopilotError) => e.code)).toBe('stream')
    const truncated = async () => new Response(streamOf([sse([{ type: 'delta', text: 'x' }])]))
    expect(await askCopilot(base(truncated as typeof fetch)).catch((e: CopilotError) => e.code)).toBe('stream')
  })

  it('rethrows the abort when the learner stops the request', async () => {
    const ctrl = new AbortController()
    ctrl.abort()
    const fetchImpl = async (_: unknown, init?: RequestInit) => { init?.signal?.throwIfAborted(); return new Response('') }
    const err = await askCopilot(base(fetchImpl as typeof fetch, { signal: ctrl.signal })).catch((e: unknown) => e)
    expect(err).not.toBeInstanceOf(CopilotError)
  })
})
