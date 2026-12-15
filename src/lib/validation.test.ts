import { describe, expect, it } from 'vitest'
import { validateNickname } from './validation'

describe('validateNickname', () => {
  it('accepts and normalises valid names', () => {
    expect(validateNickname('  Neo   Coder ')).toEqual({ ok: true, value: 'Neo Coder' })
    expect(validateNickname('byte_99')).toEqual({ ok: true, value: 'byte_99' })
    expect(validateNickname('Zoë')).toEqual({ ok: true, value: 'Zoë' })
  })
  it('rejects bad names', () => {
    expect(validateNickname('ab').ok).toBe(false)
    expect(validateNickname('x'.repeat(21)).ok).toBe(false)
    expect(validateNickname('<script>').ok).toBe(false)
    expect(validateNickname('_edge').ok).toBe(false)
    expect(validateNickname('edge-').ok).toBe(false)
  })
})
