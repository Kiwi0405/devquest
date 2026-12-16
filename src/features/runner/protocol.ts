/** Messages the sandbox runtime (runtime.js) posts to the app. Every message carries the run's nonce. */
export type ConsoleLevel = 'log' | 'info' | 'debug' | 'warn' | 'error'

export interface ConsoleEntry {
  id: number
  level: ConsoleLevel
  text: string
  /** script.js position, for runtime errors. */
  line?: number | null
  column?: number | null
}

export interface TestOutcome {
  id: string
  passed: boolean
  detail?: string
}

export type RuntimeMessage =
  | { __dq: string; type: 'console'; level: ConsoleLevel | 'clear'; text: string }
  | { __dq: string; type: 'error'; text: string; line: number | null; column: number | null }
  | { __dq: string; type: 'ready' }
  | { __dq: string; type: 'results'; results: TestOutcome[] }

const TYPES = new Set(['console', 'error', 'ready', 'results'])

/**
 * Accepts a message only from the expected frame and run. The sandbox is untrusted: everything it
 * sends is shape-checked and size-limited before the UI uses it.
 */
export function readMessage(event: MessageEvent, frame: Window | null, nonce: string): RuntimeMessage | null {
  if (!frame || event.source !== frame) return null
  const d = event.data as Record<string, unknown> | null
  if (!d || typeof d !== 'object' || d.__dq !== nonce || typeof d.type !== 'string' || !TYPES.has(d.type)) return null
  const text = (v: unknown) => (typeof v === 'string' ? v.slice(0, 4000) : '')
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
  switch (d.type) {
    case 'console': {
      const level = ['log', 'info', 'debug', 'warn', 'error', 'clear'].includes(d.level as string) ? (d.level as ConsoleLevel | 'clear') : 'log'
      return { __dq: nonce, type: 'console', level, text: text(d.text) }
    }
    case 'error':
      return { __dq: nonce, type: 'error', text: text(d.text), line: num(d.line), column: num(d.column) }
    case 'ready':
      return { __dq: nonce, type: 'ready' }
    case 'results': {
      const list = Array.isArray(d.results) ? d.results.slice(0, 200) : []
      const results: TestOutcome[] = list
        .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object' && typeof (r as Record<string, unknown>).id === 'string')
        .map((r) => ({ id: r.id as string, passed: r.passed === true, detail: typeof r.detail === 'string' ? r.detail.slice(0, 600) : undefined }))
      return { __dq: nonce, type: 'results', results }
    }
  }
  return null
}
