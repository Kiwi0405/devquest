/**
 * The one Emmet abbreviation learners reach for first, as in VS Code: `!` (or `html:5`) + Tab/Enter
 * expands into an HTML5 document skeleton.
 */
export const BOILERPLATE_LINES = [
  '<!DOCTYPE html>',
  '<html lang="en">',
  '<head>',
  '  <meta charset="UTF-8">',
  '  <meta name="viewport" content="width=device-width, initial-scale=1.0">',
  '  <title>Document</title>',
  '</head>',
  '<body>',
  '  ',
  '</body>',
  '</html>',
]

export interface Abbreviation {
  /** Index where the abbreviation starts. */
  start: number
  /** Index where the abbreviation ends (the caret). */
  end: number
  indent: string
}

/** The abbreviation the caret sits right after, if the rest of its line is empty. */
export function findAbbreviation(value: string, caret: number): Abbreviation | null {
  const lineStart = value.lastIndexOf('\n', caret - 1) + 1
  const lineEndRaw = value.indexOf('\n', caret)
  const lineEnd = lineEndRaw === -1 ? value.length : lineEndRaw
  const before = value.slice(lineStart, caret)
  const after = value.slice(caret, lineEnd)
  const m = /^(\s*)(!|html:5)$/.exec(before)
  if (!m || after.trim()) return null
  return { start: lineStart + m[1].length, end: caret, indent: m[1] }
}

/** Expands the abbreviation; returns the new text and where the caret goes (inside <body>). */
export function expandBoilerplate(value: string, abbr: Abbreviation): { value: string; caret: number } {
  const lines = BOILERPLATE_LINES.map((l, i) => (i === 0 ? l : abbr.indent + l))
  const text = lines.join('\n')
  const bodyLine = BOILERPLATE_LINES.indexOf('  ')
  const caretOffset = lines.slice(0, bodyLine).reduce((n, l) => n + l.length + 1, 0) + lines[bodyLine].length
  return { value: value.slice(0, abbr.start) + text + value.slice(abbr.end), caret: abbr.start + caretOffset }
}
