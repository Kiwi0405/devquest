import { describe, expect, it } from 'vitest'
import { buildRunnerDocument, RUNNER_CSP } from './document'

const page = (head: string, body = '') => `<!DOCTYPE html><html><head>${head}</head><body>${body}</body></html>`
const build = (html: string, js = '', css = '', tests?: { id: string; code: string }[]) => buildRunnerDocument({ html, css, js }, { nonce: 'n0nce', tests })

describe('buildRunnerDocument', () => {
  it('puts the CSP and runtime before anything the learner wrote', () => {
    const { html } = build(page('<script>early()</script>'))
    const csp = html.indexOf(RUNNER_CSP)
    const runtime = html.indexOf('__dqGuard = function')
    expect(csp).toBeGreaterThan(-1)
    expect(runtime).toBeGreaterThan(csp)
    expect(html.indexOf('early()')).toBeGreaterThan(runtime)
    expect(html).toContain('"nonce":"n0nce"')
  })

  it('inlines script.js where it is linked, and moves deferred scripts to the end of the body', () => {
    const plain = build(page('', '<p>x</p><script src="script.js"></script>'), 'go()').html
    expect(plain).toMatch(/<p>x<\/p><script>go\(\)\n\/\/# sourceURL=script\.js/)
    const deferred = build(page('<script src="./script.js" defer></script>', '<p>x</p>'), 'go()').html
    expect(deferred.indexOf('go()')).toBeGreaterThan(deferred.indexOf('<p>x</p>'))
    expect(deferred).not.toMatch(/src=["']?\.?\/?script\.js/)
  })

  it('adds script.js with a warning when the HTML does not load it', () => {
    const out = build(page('', '<p>x</p>'), 'go()')
    expect(out.html).toContain('go()')
    expect(out.warnings.join(' ')).toMatch(/doesn't load script\.js/)
  })

  it('runs plain JavaScript without any HTML', () => {
    const out = build('', 'console.log(1)')
    expect(out.html).toMatch(/<!DOCTYPE html>/)
    expect(out.html).toContain('console.log(1)')
    expect(out.warnings).toEqual([])
  })

  it('guards loops in script.js and in inline scripts', () => {
    const { html } = build(page('', '<script>while(true){}</script><script src="script.js"></script>'), 'for(;;){}')
    expect(html).toContain('while(true){__dqGuard();}')
    expect(html).toContain('for(;;){__dqGuard();}')
  })

  it('reports a syntax error and leaves script.js out', () => {
    const out = build(page('', '<script src="script.js"></script>'), 'let = ;')
    expect(out.syntaxError?.line).toBe(1)
    expect(out.html).not.toContain('let = ;')
  })

  it('cannot be broken out of with a closing script tag', () => {
    const { html } = build(page('', '<script src="script.js"></script>'), 'const s = "</script><img src=x onerror=alert(1)>"')
    expect(html).not.toContain('"</script><img')
    expect(html).toContain('<\\/script><img')
  })

  it('appends tests after the learner code and starts them', () => {
    const { html } = build(page('', '<script src="script.js"></script>'), 'function f() {}', '', [{ id: 't1', code: 'expect(f()).toBeUndefined()' }])
    expect(html.indexOf('__dq.test("t1"')).toBeGreaterThan(html.indexOf('function f() {}'))
    expect(html).toContain('__dq.start();')
  })

  it('warns about external scripts, which cannot load offline', () => {
    expect(build(page('<script src="https://cdn.example.com/lib.js"></script>')).warnings.join(' ')).toMatch(/offline/)
  })
})
