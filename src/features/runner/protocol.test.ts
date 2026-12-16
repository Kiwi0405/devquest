import { describe, expect, it } from 'vitest'
import { readMessage } from './protocol'

const frame = {} as Window
const msg = (data: unknown, source: unknown = frame) => ({ data, source }) as MessageEvent

describe('readMessage', () => {
  it('accepts messages from the right frame with the right nonce', () => {
    expect(readMessage(msg({ __dq: 'abc', type: 'ready' }), frame, 'abc')).toEqual({ __dq: 'abc', type: 'ready' })
  })
  it('ignores other frames, other runs and unknown types', () => {
    expect(readMessage(msg({ __dq: 'abc', type: 'ready' }, {}), frame, 'abc')).toBeNull()
    expect(readMessage(msg({ __dq: 'xyz', type: 'ready' }), frame, 'abc')).toBeNull()
    expect(readMessage(msg({ __dq: 'abc', type: 'grant-xp' }), frame, 'abc')).toBeNull()
    expect(readMessage(msg('hello'), frame, 'abc')).toBeNull()
  })
  it('sanitises results and console text', () => {
    const r = readMessage(msg({ __dq: 'abc', type: 'results', results: [{ id: 't', passed: 'yes' }, { nope: 1 }, { id: 'u', passed: true, detail: 'x'.repeat(5000) }] }), frame, 'abc')
    expect(r).toEqual({ __dq: 'abc', type: 'results', results: [{ id: 't', passed: false, detail: undefined }, { id: 'u', passed: true, detail: 'x'.repeat(600) }] })
    const c = readMessage(msg({ __dq: 'abc', type: 'console', level: 'evil', text: 'y'.repeat(9000) }), frame, 'abc')
    expect(c).toEqual({ __dq: 'abc', type: 'console', level: 'log', text: 'y'.repeat(4000) })
  })
})
