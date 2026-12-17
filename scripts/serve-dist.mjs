// Serves a production build the way Vercel will: vercel.json's headers and SPA rewrite, real files first.
// Used by the Playwright suite (tests/e2e). Usage: node scripts/serve-dist.mjs [dir=dist] [port=4173]
import { createReadStream, readFileSync, statSync } from 'node:fs'
import http from 'node:http'
import { extname, join, normalize } from 'node:path'

const dir = process.argv[2] ?? 'dist'
const port = Number(process.argv[3] ?? 4173)
const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json', '.json': 'application/json',
}
const toRegex = (source) => new RegExp('^' + source.replace(/\(\.\*\)/g, '(.*)').replace(/\./g, '\\.').replace(/\\\.\*/g, '.*') + '$')

http.createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  let file = normalize(join(dir, path))
  if (!file.startsWith(normalize(dir))) { res.writeHead(400); return res.end() }
  let found = false
  try { found = statSync(file).isFile() } catch { /* not a file */ }
  if (!found) file = join(dir, 'index.html') // the SPA rewrite
  const headers = { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' }
  for (const rule of config.headers) if (toRegex(rule.source).test(path)) for (const h of rule.headers) headers[h.key] = h.value
  res.writeHead(200, headers)
  createReadStream(file).pipe(res)
}).listen(port, '127.0.0.1', () => console.log(`serving ${dir} with vercel.json headers on http://127.0.0.1:${port}`))
