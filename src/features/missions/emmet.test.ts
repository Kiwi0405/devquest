import { describe, expect, it } from 'vitest'
import { expandBoilerplate, findAbbreviation } from './emmet'

describe('emmet ! boilerplate', () => {
  it('detects ! alone on a line, before the caret', () => {
    expect(findAbbreviation('!', 1)).toEqual({ start: 0, end: 1, indent: '' })
    expect(findAbbreviation('<p>\n  !\n</p>', 7)).toEqual({ start: 6, end: 7, indent: '  ' })
    expect(findAbbreviation('html:5', 6)).not.toBeNull()
  })
  it('ignores ! inside other text', () => {
    expect(findAbbreviation('Hello!', 6)).toBeNull()
    expect(findAbbreviation('<!-- x', 2)).toBeNull()
    expect(findAbbreviation('! more', 1)).toBeNull()
  })
  it('expands into a valid skeleton with the caret inside body', () => {
    const r = expandBoilerplate('!', findAbbreviation('!', 1)!)
    expect(r.value.startsWith('<!DOCTYPE html>\n<html lang="en">')).toBe(true)
    expect(r.value).toContain('<meta name="viewport" content="width=device-width, initial-scale=1.0">')
    expect(r.value.slice(0, r.caret).endsWith('<body>\n  ')).toBe(true)
    expect(r.value.slice(r.caret).startsWith('\n</body>')).toBe(true)
  })
})
