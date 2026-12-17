import { Fragment, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * A deliberately tiny Markdown subset for authored lesson text: paragraphs, `- ` lists
 * (two-space nesting), `code`, **bold** and *emphasis*. Renders React nodes only, never raw HTML.
 */
function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const tok = m[0]
    const key = `${keyBase}-${i++}`
    if (tok.startsWith('`')) out.push(<code key={key} className="rounded-md border border-line bg-code-bg px-1.5 py-0.5 font-mono text-[0.86em] text-neon-cyan">{tok.slice(1, -1)}</code>)
    else if (tok.startsWith('**')) out.push(<strong key={key} className="font-semibold text-ink">{tok.slice(2, -2)}</strong>)
    else out.push(<em key={key}>{tok.slice(1, -1)}</em>)
    last = m.index + tok.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

type Block = { kind: 'p'; text: string } | { kind: 'ul'; items: { text: string; children: string[] }[] }

function parse(src: string): Block[] {
  const blocks: Block[] = []
  for (const line of src.split('\n')) {
    const nested = /^ {2,}- (.*)$/.exec(line)
    const item = /^- (.*)$/.exec(line)
    const last = blocks[blocks.length - 1]
    if (nested && last?.kind === 'ul' && last.items.length) last.items[last.items.length - 1].children.push(nested[1])
    else if (item) {
      if (last?.kind === 'ul') last.items.push({ text: item[1], children: [] })
      else blocks.push({ kind: 'ul', items: [{ text: item[1], children: [] }] })
    } else if (line.trim()) blocks.push({ kind: 'p', text: line.trim() })
    else blocks.push({ kind: 'p', text: '' })
  }
  return blocks.filter((b) => b.kind !== 'p' || b.text)
}

export function Markdown({ source, className }: { source: string; className?: string }) {
  return (
    <div className={cn('space-y-3 text-[15px] leading-relaxed text-ink/90', className)}>
      {parse(source).map((b, i) =>
        b.kind === 'p' ? (
          <p key={i}>{inline(b.text, `p${i}`)}</p>
        ) : (
          <ul key={i} className="space-y-1.5">
            {b.items.map((it, j) => (
              <li key={j} className="relative pl-5">
                <span className="absolute left-1 top-[0.6em] h-1.5 w-1.5 rotate-45 bg-neon-cyan/80" aria-hidden />
                {inline(it.text, `l${i}-${j}`)}
                {it.children.length > 0 && (
                  <ul className="mt-1 space-y-1">
                    {it.children.map((c, k) => (
                      <li key={k} className="relative pl-5 text-dim"><span className="absolute left-1 top-[0.65em] h-1 w-1 rounded-full bg-dim" aria-hidden /><Fragment>{inline(c, `c${i}-${j}-${k}`)}</Fragment></li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        ),
      )}
    </div>
  )
}

/** Read-only code sample with a language label. */
export function CodeBlock({ code, language }: { code: string; language: string }) {
  return (
    <figure className="overflow-hidden rounded-xl border border-line bg-code-bg">
      <figcaption className="flex items-center justify-between border-b border-line px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-dim">
        <span>{language === 'css' ? 'styles.css' : 'index.html'}</span>
        <span>Example</span>
      </figcaption>
      <pre tabIndex={0} className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-ink/90"><code>{code}</code></pre>
    </figure>
  )
}
