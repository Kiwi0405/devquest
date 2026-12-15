import type { Files } from '@/curriculum/content'

/**
 * Builds the srcdoc for a learner's HTML/CSS. Safety model:
 * - The iframe that renders it never gets `allow-scripts`, so no script or inline handler can run.
 * - A CSP meta forbids every network fetch (images only from data:/blob:, no external CSS/fonts).
 * - `<base target="_blank">` + a sandbox without allow-popups makes link clicks inert.
 * JavaScript execution arrives in Phase 4 in a separate, opaque-origin sandbox.
 */
export const CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; form-action 'none'"

const STYLESHEET_LINK = /<link\b(?=[^>]*\brel=["']?stylesheet)(?=[^>]*\bhref=["']?(?:\.\/)?styles\.css["']?)[^>]*>/gi

export function isStylesheetLinked(html: string): boolean {
  STYLESHEET_LINK.lastIndex = 0
  return STYLESHEET_LINK.test(html)
}

const PALETTE: Record<string, [string, string]> = {
  glowcap: ['#a3ff66', '#1d4d2b'], moth: ['#00e5ff', '#1b2540'], waystone: ['#9fb4a6', '#22382b'], lantern: ['#ffaa48', '#3a2410'],
  fern: ['#7ee081', '#15301e'], river: ['#477bff', '#0c1a3a'], ridge: ['#985eff', '#1e1438'], grove: ['#a3ff66', '#0f2418'], divider: ['#2c4a37', '#0b1410'],
}

/** A placeholder illustration for `assets/<name>.svg`, so mission images render without any network. */
export function assetDataUri(name: string): string {
  const [a, b] = PALETTE[name] ?? ['#00e5ff', '#151d31']
  const tall = name === 'divider'
  const svg = tall
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="12" viewBox="0 0 320 12"><rect y="5" width="320" height="2" rx="1" fill="${a}"/></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="#080a12"/></linearGradient></defs><rect width="320" height="200" fill="url(#g)"/><circle cx="160" cy="92" r="42" fill="none" stroke="${a}" stroke-width="4"/><circle cx="160" cy="92" r="14" fill="${a}"/><text x="160" y="176" fill="${a}" font-family="monospace" font-size="16" text-anchor="middle">${name}</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export function buildDocument(files: Files): string {
  const css = files.css.replace(/<\/style/gi, '<\\/style')
  let html = files.html
    .replace(/<meta\b[^>]*http-equiv=["']?refresh[^>]*>/gi, '') // no self-navigation
    .replace(STYLESHEET_LINK, `<style data-devquest="styles.css">\n${css}\n</style>`)
  html = html.replace(/(\bsrc=["'])(?:\.\/)?assets\/([a-z0-9-]+)\.svg(["'])/gi, (_m, pre: string, name: string, post: string) => `${pre}${assetDataUri(name.toLowerCase())}${post}`)
  const guard = `<meta http-equiv="Content-Security-Policy" content="${CSP}"><base target="_blank">`
  const head = /<head\b[^>]*>/i.exec(html)
  if (head) return html.slice(0, head.index + head[0].length) + guard + html.slice(head.index + head[0].length)
  const doctype = /^\s*<!doctype[^>]*>/i.exec(html)
  if (doctype) return doctype[0] + guard + html.slice(doctype[0].length)
  return guard + html
}
