import { describe, expect, it } from 'vitest'
import type { Check, Files } from '@/curriculum/content'
import { check } from '@/curriculum/builders'
import { contrastRatio, evaluate, parseColor, runCheck, type Render } from './checks'
import { buildDocument, isStylesheetLinked } from './document'

/** jsdom has no layout, so these tests cover the structural checks; layout checks run in the browser verifier. */
function jsdomRender(html: string): Render {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return async () => ({ doc, win: window })
}

const run = (c: Check, html: string, css = '') => runCheck(c, { html, css }, jsdomRender(html))

describe('structural checks', () => {
  it('doctype', async () => {
    expect((await run(check.doctype(), '<!DOCTYPE html><html><body></body></html>')).passed).toBe(true)
    expect((await run(check.doctype(), '<html><body></body></html>')).passed).toBe(false)
  })

  it('exists with min/max', async () => {
    const html = '<main><p>a</p><p>b</p></main>'
    expect((await run(check.exists('p', 'p', 'p', 2), html)).passed).toBe(true)
    expect((await run(check.exists('p', 'p', 'p', 3), html)).passed).toBe(false)
    expect((await run(check.exists('m', 'm', 'main', 1, 1), html)).passed).toBe(true)
    expect((await run(check.absent('d', 'd', 'div.header'), html)).passed).toBe(true)
    expect((await run(check.absent('d', 'd', 'p'), html)).detail).toMatch(/Remove/)
  })

  it('reports invalid selectors instead of throwing', async () => {
    expect((await run(check.exists('x', 'x', '[[['), '<p></p>')).detail).toMatch(/Invalid selector/)
  })

  it('attr requires every match to have the attribute', async () => {
    const c = check.attr('t', 't', 'input', 'type', '^email$')
    expect((await run(c, '<input type="email"><input type="email">')).passed).toBe(true)
    expect((await run(c, '<input type="email"><input type="text">')).passed).toBe(false)
    expect((await run(check.attr('r', 'r', 'input', 'required'), '<input required>')).passed).toBe(true)
  })

  it('labels', async () => {
    expect((await run(check.labels(), '<label for="a">A</label><input id="a"><label>B <input></label><input aria-label="C"><input type="submit">')).passed).toBe(true)
    expect((await run(check.labels(), '<label for="a">A</label><input id="a">Name <input>')).passed).toBe(false)
  })

  it('alt allows empty alt for decorative images', async () => {
    expect((await run(check.alt(), '<img src="a" alt=""><img src="b" alt="Moth">')).passed).toBe(true)
    expect((await run(check.alt(), '<img src="a">')).passed).toBe(false)
  })

  it('headings: one h1, no skipped levels', async () => {
    expect((await run(check.headings(), '<h1></h1><h2></h2><h3></h3><h2></h2>')).passed).toBe(true)
    expect((await run(check.headings(), '<h1></h1><h3></h3>')).passed).toBe(false)
    expect((await run(check.headings(), '<h1></h1><h1></h1>')).passed).toBe(false)
    expect((await run(check.headings(), '<h2></h2><h1></h1>')).passed).toBe(false)
  })

  it('source with negate', async () => {
    const c = check.source('imp', 'no important', 'css', '!\\s*important', { negate: true })
    expect((await run(c, '', 'a{color:red}')).passed).toBe(true)
    expect((await run(c, '', 'a{color:red !important}')).passed).toBe(false)
  })

  it('evaluate summarises and warns about an unlinked stylesheet', async () => {
    const files: Files = { html: '<h1>Hi</h1>', css: 'h1{color:red}' }
    const ev = await evaluate([check.exists('h1', 'h1', 'h1')], files, jsdomRender(files.html), { stylesheetLinked: false })
    expect(ev.allPassed).toBe(true)
    expect(ev.warnings).toHaveLength(1)
  })
})

describe('contrast maths', () => {
  it('matches WCAG reference values', () => {
    expect(contrastRatio(parseColor('rgb(0, 0, 0)')!, parseColor('rgb(255, 255, 255)')!)).toBeCloseTo(21, 1)
    expect(contrastRatio(parseColor('rgb(119, 119, 119)')!, parseColor('rgb(255, 255, 255)')!)).toBeCloseTo(4.48, 1)
  })
  it('parses rgba and modern syntax', () => {
    expect(parseColor('rgba(0, 0, 0, 0)')).toEqual([0, 0, 0, 0])
    expect(parseColor('rgb(10 20 30 / 0.5)')).toEqual([10, 20, 30, 0.5])
  })
})

describe('document builder', () => {
  it('injects the CSP and inlines the linked stylesheet', () => {
    const html = '<!DOCTYPE html><html><head><link rel="stylesheet" href="styles.css"></head><body><img src="assets/moth.svg"></body></html>'
    const out = buildDocument({ html, css: 'body{color:red}' })
    expect(out).toMatch(/^<!DOCTYPE html><html><head><meta http-equiv="Content-Security-Policy"/)
    expect(out).toContain('body{color:red}')
    expect(out).not.toContain('href="styles.css"')
    expect(out).toContain('src="data:image/svg+xml,')
    expect(isStylesheetLinked(html)).toBe(true)
  })
  it('does not apply CSS that is not linked, and strips meta refresh', () => {
    const out = buildDocument({ html: '<head><meta http-equiv="refresh" content="0;url=https://example.com"></head>', css: 'body{color:red}' })
    expect(out).not.toContain('color:red')
    expect(out).not.toContain('refresh')
  })
  it('keeps the doctype first when there is no head', () => {
    expect(buildDocument({ html: '<!DOCTYPE html><p>x</p>', css: '' })).toMatch(/^<!DOCTYPE html><meta/)
  })
  it('neutralises a </style> breakout in CSS', () => {
    const out = buildDocument({ html: '<head><link rel="stylesheet" href="styles.css"></head>', css: '</style><img src=x>' })
    expect(out).not.toContain('</style><img')
  })
})
