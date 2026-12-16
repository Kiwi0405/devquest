import type { Check, Files } from '@/curriculum/content'

export interface CheckResult {
  id: string
  label: string
  passed: boolean
  /** A short, specific explanation when a check fails. */
  detail?: string
}

/** A rendered document at a given viewport width. */
export interface Rendered {
  doc: Document
  win: Window
}

/** Renders files at a viewport width. The browser implementation uses a script-free sandboxed iframe. */
export type Render = (width: number) => Promise<Rendered>

const DEFAULT_VIEWPORT = 1024
const PHONE = 375

const FORM_CONTROLS = 'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="image"]), select, textarea'

function regex(pattern: string, flags = 'i'): RegExp {
  return new RegExp(pattern, flags)
}

const all = (doc: Document, selector: string) => Array.from(doc.querySelectorAll(selector))

function safeQuery(doc: Document, selector: string): Element[] | string {
  try {
    return all(doc, selector)
  } catch {
    return `Invalid selector: ${selector}`
  }
}

export function hasLabel(el: Element): boolean {
  if (el.getAttribute('aria-label')?.trim()) return true
  const by = el.getAttribute('aria-labelledby')
  if (by && by.split(/\s+/).some((id) => el.ownerDocument.getElementById(id)?.textContent?.trim())) return true
  const labels = (el as HTMLInputElement).labels
  if (labels && Array.from(labels).some((l) => l.textContent?.trim())) return true
  // jsdom fallback for labels
  const id = el.getAttribute('id')
  if (id && Array.from(el.ownerDocument.querySelectorAll('label')).some((l) => l.htmlFor === id && l.textContent?.trim())) return true
  return Boolean(el.closest('label')?.textContent?.trim())
}

// ── colour maths for contrast (WCAG 2.x) ──
type RGBA = [number, number, number, number]

export function parseColor(value: string): RGBA | null {
  const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/i.exec(value)
  if (!m) return null
  let a = m[4] === undefined ? 1 : parseFloat(m[4])
  if (m[4]?.endsWith('%')) a /= 100
  return [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3]), a]
}

function over(top: RGBA, bottom: RGBA): RGBA {
  const a = top[3]
  return [top[0] * a + bottom[0] * (1 - a), top[1] * a + bottom[1] * (1 - a), top[2] * a + bottom[2] * (1 - a), 1]
}

function luminance([r, g, b]: RGBA): number {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

export function contrastRatio(fg: RGBA, bg: RGBA): number {
  const [l1, l2] = [luminance(fg), luminance(bg)].sort((a, b) => b - a)
  return (l1 + 0.05) / (l2 + 0.05)
}

function effectiveBackground(el: Element, win: Window): RGBA {
  const layers: RGBA[] = []
  for (let node: Element | null = el; node; node = node.parentElement) {
    const c = parseColor(win.getComputedStyle(node).backgroundColor)
    if (c && c[3] > 0) {
      layers.push(c)
      if (c[3] >= 1) break
    }
  }
  let result: RGBA = [255, 255, 255, 1] // canvas default
  for (const layer of layers.reverse()) result = over(layer, result)
  return result
}

function textContrast(el: Element, win: Window): number | null {
  const fg = parseColor(win.getComputedStyle(el).color)
  if (!fg) return null
  const bg = effectiveBackground(el, win)
  return contrastRatio(over(fg, bg), bg)
}

/** Evaluates one check against rendered documents. Exported for unit tests. */
export async function runCheck(check: Check, files: Files, render: Render): Promise<CheckResult> {
  const base = { id: check.id, label: check.label }
  const pass = (): CheckResult => ({ ...base, passed: true })
  const fail = (detail: string): CheckResult => ({ ...base, passed: false, detail })

  if (check.type === 'source') {
    let found: boolean
    try {
      found = regex(check.pattern, check.flags ?? 'i').test(check.file === 'html' ? files.html : check.file === 'css' ? files.css : files.js ?? '')
    } catch {
      return fail('This check is misconfigured.')
    }
    if (check.negate) return found ? fail(`Your ${check.file === 'js' ? 'JavaScript' : check.file.toUpperCase()} still contains something this check forbids.`) : pass()
    return found ? pass() : fail(`Not found in your ${check.file === 'js' ? 'JavaScript' : check.file.toUpperCase()} yet.`)
  }

  if (check.type === 'responsive') {
    const [phone, desktop] = await Promise.all([render(PHONE), render(DEFAULT_VIEWPORT)])
    const a = phone.doc.querySelector(check.selector)
    const b = desktop.doc.querySelector(check.selector)
    if (!a || !b) return fail(`No element matches ${check.selector}.`)
    const changed = check.props.some((p) => phone.win.getComputedStyle(a).getPropertyValue(p) !== desktop.win.getComputedStyle(b).getPropertyValue(p))
    return changed ? pass() : fail(`${check.selector} looks the same at 375px and 1024px. Add a media query or an auto-fitting layout.`)
  }

  const { doc, win } = await render(check.viewport ?? DEFAULT_VIEWPORT)
  const at = check.viewport ? ` at ${check.viewport}px` : ''

  switch (check.type) {
    case 'doctype':
      return doc.doctype?.name.toLowerCase() === 'html' && doc.compatMode === 'CSS1Compat' ? pass() : fail('The first line must be <!DOCTYPE html>.')

    case 'exists': {
      const els = safeQuery(doc, check.selector)
      if (typeof els === 'string') return fail(els)
      const min = check.min ?? 1
      if (els.length < min) return fail(min === 1 ? `Nothing matches ${check.selector} yet.` : `Found ${els.length} of ${min} needed (${check.selector}).`)
      if (check.max !== undefined && els.length > check.max) return fail(check.max === 0 ? `Remove: ${check.selector} (found ${els.length}).` : `Found ${els.length}, but at most ${check.max} allowed (${check.selector}).`)
      return pass()
    }

    case 'attr': {
      const els = safeQuery(doc, check.selector)
      if (typeof els === 'string') return fail(els)
      if (!els.length) return fail(`Nothing matches ${check.selector}.`)
      const bad = els.find((el) => {
        const v = el.getAttribute(check.attr)
        if (v === null) return true
        return check.pattern ? !regex(check.pattern).test(v) : false
      })
      if (!bad) return pass()
      const v = bad.getAttribute(check.attr)
      return fail(v === null ? `${check.selector} is missing the ${check.attr} attribute.` : `${check.selector} has ${check.attr}="${v}", which is not what this check expects.`)
    }

    case 'text': {
      const els = safeQuery(doc, check.selector)
      if (typeof els === 'string') return fail(els)
      if (!els.length) return fail(`Nothing matches ${check.selector}.`)
      return els.some((el) => regex(check.pattern).test(el.textContent ?? '')) ? pass() : fail(`${check.selector} does not contain the expected text.`)
    }

    case 'style': {
      const els = safeQuery(doc, check.selector)
      if (typeof els === 'string') return fail(els)
      if (!els.length) return fail(`Nothing matches ${check.selector}.`)
      for (const el of els) {
        const value = win.getComputedStyle(el).getPropertyValue(check.prop).trim()
        const matches = regex(check.pattern).test(value)
        if (matches === Boolean(check.negate)) return fail(`${check.selector} has ${check.prop}: ${value || '(none)'}${at}.`)
      }
      return pass()
    }

    case 'size': {
      const el = doc.querySelector(check.selector)
      if (!el) return fail(`Nothing matches ${check.selector}.`)
      const actual = el.getBoundingClientRect()[check.dimension]
      return Math.abs(actual - check.px) <= (check.tolerance ?? 1) ? pass() : fail(`${check.selector} is ${Math.round(actual * 10) / 10}px ${check.dimension}${at}, expected ${check.px}px.`)
    }

    case 'labels': {
      const missing = all(doc, FORM_CONTROLS).filter((el) => !hasLabel(el))
      return missing.length ? fail(`${missing.length} form control${missing.length > 1 ? 's have' : ' has'} no label.`) : pass()
    }

    case 'alt': {
      const missing = all(doc, 'img').filter((img) => !img.hasAttribute('alt'))
      return missing.length ? fail(`${missing.length} image${missing.length > 1 ? 's have' : ' has'} no alt attribute.`) : pass()
    }

    case 'headings': {
      const hs = all(doc, 'h1, h2, h3, h4, h5, h6').map((h) => Number(h.tagName[1]))
      const h1s = hs.filter((l) => l === 1).length
      if (h1s !== 1) return fail(h1s === 0 ? 'The page needs one <h1>.' : `Found ${h1s} <h1> elements; use exactly one.`)
      if (hs[0] !== 1) return fail(`The first heading is an <h${hs[0]}>; start the outline with the <h1>.`)
      for (let i = 1; i < hs.length; i++) {
        if (hs[i] > hs[i - 1] + 1) return fail(`An <h${hs[i - 1]}> is followed by an <h${hs[i]}>: a level was skipped.`)
      }
      return pass()
    }

    case 'contrast': {
      const els = safeQuery(doc, check.selector)
      if (typeof els === 'string') return fail(els)
      if (!els.length) return fail(`Nothing matches ${check.selector}.`)
      let worst = Infinity
      for (const el of els) worst = Math.min(worst, textContrast(el, win) ?? Infinity)
      if (worst === Infinity) return fail('Could not read the text colour.')
      const r = Math.round(worst * 100) / 100
      return worst >= check.min ? pass() : fail(`Contrast is ${r}:1; it needs at least ${check.min}:1.`)
    }

    case 'no-overflow': {
      const root = doc.documentElement
      const overflow = root.scrollWidth - root.clientWidth
      return overflow <= 1 ? pass() : fail(`The page is ${Math.round(overflow)}px wider than the ${check.viewport ?? DEFAULT_VIEWPORT}px screen.`)
    }

    case 'test':
      return fail('This check runs in the JavaScript sandbox.')
  }
}

export interface Evaluation {
  results: CheckResult[]
  passed: number
  total: number
  allPassed: boolean
  /** Shown when CSS exists but isn't linked, the most common beginner mistake. */
  warnings: string[]
}

export async function evaluate(checks: Check[], files: Files, render: Render, opts: { stylesheetLinked: boolean }): Promise<Evaluation> {
  const results: CheckResult[] = []
  for (const c of checks) {
    try {
      results.push(await runCheck(c, files, render))
    } catch (e) {
      results.push({ id: c.id, label: c.label, passed: false, detail: e instanceof Error ? e.message : 'The check could not run.' })
    }
  }
  const passed = results.filter((r) => r.passed).length
  const warnings: string[] = []
  if (files.css.trim() && !opts.stylesheetLinked) warnings.push('Your CSS is not applied: link it in the head with <link rel="stylesheet" href="styles.css">.')
  return { results, passed, total: results.length, allPassed: passed === results.length, warnings }
}
