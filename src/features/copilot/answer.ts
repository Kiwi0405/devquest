export type AnswerPart = { kind: 'text'; text: string } | { kind: 'code'; lang: string; code: string; open: boolean }

/**
 * Splits an AI answer into prose and fenced code blocks. Works on partial (still streaming) text:
 * an unclosed fence becomes an open code block. Headings become plain bold lines.
 */
export function splitAnswer(src: string): AnswerPart[] {
  const parts: AnswerPart[] = []
  const lines = src.split('\n')
  let text: string[] = []
  let code: { lang: string; lines: string[] } | null = null
  const flushText = () => {
    const t = text.join('\n').trim()
    if (t) parts.push({ kind: 'text', text: t })
    text = []
  }
  for (const line of lines) {
    const fence = /^\s*```\s*([\w+-]*)\s*$/.exec(line)
    if (code) {
      if (fence && !fence[1]) {
        parts.push({ kind: 'code', lang: code.lang, code: code.lines.join('\n'), open: false })
        code = null
      } else code.lines.push(line)
    } else if (fence) {
      flushText()
      code = { lang: fence[1].toLowerCase(), lines: [] }
    } else {
      const heading = /^#{1,6}\s+(.*)$/.exec(line)
      text.push(heading ? `**${heading[1].replace(/\*\*/g, '')}**` : line.replace(/^(\s*)[*+] /, '$1- '))
    }
  }
  flushText()
  if (code) parts.push({ kind: 'code', lang: code.lang, code: code.lines.join('\n'), open: true })
  return parts
}
