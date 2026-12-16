import { describe, expect, it } from 'vitest'
import { GUARD, instrument } from './guard'

const guards = (code: string) => code.split(`${GUARD}()`).length - 1

describe('instrument', () => {
  it('guards every kind of loop', () => {
    const src = 'for (let i = 0; i < 3; i++) { a() }\nwhile (x) y()\ndo { z() } while (q)\nfor (const k in o) {}\nfor (const v of list) f(v)'
    const out = instrument(src)
    expect(out.ok).toBe(true)
    if (out.ok) expect(guards(out.code)).toBe(5)
  })

  it('keeps line numbers unchanged', () => {
    const src = 'const a = 1\nwhile (a) b()\nfor (;;) {\n  c()\n}\nd()'
    const out = instrument(src)
    if (!out.ok) throw new Error('should parse')
    expect(out.code.split('\n')).toHaveLength(src.split('\n').length)
    expect(out.code.split('\n')[5]).toBe('d()')
  })

  it('wraps nested single-statement loops correctly', () => {
    const out = instrument('while (a) for (;;) b()')
    if (!out.ok) throw new Error('should parse')
    expect(out.code).toBe(`while (a) {${GUARD}();for (;;) {${GUARD}();b()}}`)
    expect(instrument(out.code).ok).toBe(true)
  })

  it('leaves code without loops alone', () => {
    const src = 'function add(a, b) { return a + b }'
    expect(instrument(src)).toEqual({ ok: true, code: src })
  })

  it('reports syntax errors with a 1-based position', () => {
    const out = instrument('const a = 1\nconst b = (\n')
    expect(out.ok).toBe(false)
    if (!out.ok) {
      expect(out.error.line).toBe(3)
      expect(out.error.message).toMatch(/Unexpected token/)
      expect(out.error.message).not.toMatch(/\(\d+:\d+\)/)
    }
  })

  it('understands modern syntax', () => {
    expect(instrument('const f = async () => { for await (const x of gen()) {} }; class A { #p = 1; static { } }; a?.b ?? c').ok).toBe(true)
  })
})
