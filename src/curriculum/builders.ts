import type { Check, Files, Question, Step } from './content'

/** Small helpers that keep authored mission content readable. */

type CheckBase = { id: string; label: string; viewport?: number }

export const md = (...lines: string[]) => lines.join('\n')

export const check = {
  doctype: (label = 'Starts with <!DOCTYPE html>'): Check => ({ id: 'doctype', label, type: 'doctype' }),
  exists: (id: string, label: string, selector: string, min?: number, max?: number): Check => ({ id, label, type: 'exists', selector, min, max }),
  absent: (id: string, label: string, selector: string): Check => ({ id, label, type: 'exists', selector, min: 0, max: 0 }),
  attr: (id: string, label: string, selector: string, attr: string, pattern?: string): Check => ({ id, label, type: 'attr', selector, attr, pattern }),
  text: (id: string, label: string, selector: string, pattern: string): Check => ({ id, label, type: 'text', selector, pattern }),
  style: (id: string, label: string, selector: string, prop: string, pattern: string, extra: Partial<CheckBase> & { negate?: boolean } = {}): Check =>
    ({ id, label, type: 'style', selector, prop, pattern, ...extra }),
  size: (id: string, label: string, selector: string, dimension: 'width' | 'height', px: number, tolerance = 1): Check =>
    ({ id, label, type: 'size', selector, dimension, px, tolerance }),
  source: (id: string, label: string, file: 'html' | 'css' | 'js', pattern: string, opts: { flags?: string; negate?: boolean } = {}): Check =>
    ({ id, label, type: 'source', file, pattern, ...opts }),
  labels: (label = 'Every form control has a label'): Check => ({ id: 'labels', label, type: 'labels' }),
  alt: (label = 'Every image has an alt attribute'): Check => ({ id: 'alt', label, type: 'alt' }),
  headings: (label = 'One h1 and no skipped heading levels'): Check => ({ id: 'headings', label, type: 'headings' }),
  contrast: (id: string, label: string, selector: string, min = 4.5): Check => ({ id, label, type: 'contrast', selector, min }),
  noOverflow: (label = 'No horizontal scrolling on a 375px phone', viewport = 375): Check => ({ id: `no-overflow-${viewport}`, label, type: 'no-overflow', viewport }),
  /** JavaScript run in the script sandbox after the learner's code; passes unless it throws. */
  test: (id: string, label: string, code: string, setup: { storage?: Record<string, string>; before?: string } = {}): Check =>
    ({ id, label, type: 'test', code, ...setup }),
  responsive: (id: string, label: string, selector: string, props: string[]): Check => ({ id, label, type: 'responsive', selector, props }),
}

export const concept = (title: string, body: string, example?: { language: 'html' | 'css' | 'js'; code: string }): Step =>
  ({ kind: 'concept', title, body, example })

export const quiz = (title: string, questions: Question[], passRatio = 0.7): Step => ({ kind: 'quiz', title, passRatio, questions })

export const q = (id: string, prompt: string, options: string[], answer: number, explanation: string, code?: string): Question =>
  ({ id, prompt, options, answer, explanation, code })

export const code = (s: {
  title: string; instructions: string; starter: Partial<Files>; checks: Check[]
  hints: [string, string, string]; solution: Partial<Files>; explanation: string
}): Step => ({
  kind: 'code', title: s.title, instructions: s.instructions, checks: s.checks, hints: s.hints, explanation: s.explanation,
  starter: withJs({ html: s.starter.html ?? '', css: s.starter.css ?? '' }, s.starter.js),
  solution: withJs({ html: s.solution.html ?? '', css: s.solution.css ?? '' }, s.solution.js),
})

function withJs(files: Files, js: string | undefined): Files {
  return js === undefined ? files : { ...files, js }
}

/** Wraps body markup in a standard document. `css` adds the stylesheet link. */
export function page(title: string, body: string, opts: { css?: boolean; head?: string } = {}): string {
  const head = [
    '  <meta charset="UTF-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    `  <title>${title}</title>`,
    opts.css ? '  <link rel="stylesheet" href="styles.css">' : '',
    opts.head ?? '',
  ].filter(Boolean).join('\n')
  return `<!DOCTYPE html>\n<html lang="en">\n<head>\n${head}\n</head>\n<body>\n${body.replace(/^\n|\n$/g, '')}\n</body>\n</html>\n`
}
