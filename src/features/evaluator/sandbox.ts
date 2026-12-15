import type { Files } from '@/curriculum/content'
import { buildDocument, isStylesheetLinked } from './document'
import { evaluate, type Evaluation, type Render, type Rendered } from './checks'
import type { Check } from '@/curriculum/content'

/**
 * Renders learner HTML/CSS offscreen for inspection.
 * `sandbox="allow-same-origin"` WITHOUT `allow-scripts`: the app can read the DOM and computed
 * styles, while the learner's markup cannot run any script, submit forms, open popups or navigate
 * the app. The CSP in the srcdoc blocks all network requests.
 */
function createRenderer(srcdoc: string): { render: Render; dispose(): void } {
  const frames = new Map<number, Promise<Rendered>>()
  const created: HTMLIFrameElement[] = []

  const render: Render = (width) => {
    const existing = frames.get(width)
    if (existing) return existing
    const p = new Promise<Rendered>((resolve, reject) => {
      const iframe = document.createElement('iframe')
      iframe.setAttribute('sandbox', 'allow-same-origin')
      iframe.setAttribute('aria-hidden', 'true')
      iframe.tabIndex = -1
      iframe.title = 'Evaluation frame'
      Object.assign(iframe.style, {
        position: 'fixed', left: '-20000px', top: '0', width: `${width}px`, height: '800px', border: '0', visibility: 'hidden', pointerEvents: 'none',
      })
      const timer = window.setTimeout(() => reject(new Error('The page took too long to render.')), 8000)
      iframe.addEventListener('load', () => {
        window.clearTimeout(timer)
        const doc = iframe.contentDocument
        const win = iframe.contentWindow
        if (!doc || !win) return reject(new Error('Could not read the rendered page.'))
        resolve({ doc, win })
      }, { once: true })
      iframe.srcdoc = srcdoc
      document.body.appendChild(iframe)
      created.push(iframe)
    })
    frames.set(width, p)
    return p
  }

  return { render, dispose: () => created.forEach((f) => f.remove()) }
}

export async function evaluateFiles(checks: Check[], files: Files): Promise<Evaluation> {
  const { render, dispose } = createRenderer(buildDocument(files))
  try {
    return await evaluate(checks, files, render, { stylesheetLinked: isStylesheetLinked(files.html) })
  } finally {
    dispose()
  }
}
