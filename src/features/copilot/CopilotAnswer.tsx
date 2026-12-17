import { Markdown } from '@/features/missions/Markdown'
import { splitAnswer } from './answer'

const LANG_LABEL: Record<string, string> = { html: 'HTML', css: 'CSS', js: 'JavaScript', javascript: 'JavaScript', ts: 'TypeScript', json: 'JSON', text: 'Text' }

/** Renders Copilot's Markdown as React nodes only (never raw HTML), so an answer can't inject markup. */
export function CopilotAnswer({ source }: { source: string }) {
  return (
    <div className="space-y-3">
      {splitAnswer(source).map((p, i) =>
        p.kind === 'text' ? (
          <Markdown key={i} source={p.text} className="space-y-2 text-sm" />
        ) : (
          <figure key={i} className="overflow-hidden rounded-lg border border-line bg-code-bg">
            {p.lang && <figcaption className="border-b border-line px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-dim">{LANG_LABEL[p.lang] ?? p.lang}</figcaption>}
            <pre tabIndex={0} className="overflow-x-auto p-3 font-mono text-[12.5px] leading-relaxed text-ink/90"><code>{p.code}</code></pre>
          </figure>
        ),
      )}
    </div>
  )
}
