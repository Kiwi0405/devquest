import type { MissionContent } from '../content'
import { check, code, concept, md, q, quiz } from '../builders'
import { cyberCss, cyberPage, js, labPage } from './shared'

// ───────────────────────── HTTPS Guardian ─────────────────────────

const headersStarter = js`// The tower's response middleware.

// Called for every request. Return a redirect, or null to carry on.
function redirectToHttps(req) {
  return null
}

// Headers added to every response.
function securityHeaders() {
  return {
    'X-Powered-By': 'TowerServer 2.3.1',
    'Content-Security-Policy': "default-src * 'unsafe-inline' 'unsafe-eval'",
  }
}

console.log(securityHeaders())
`

const headersSolution = js`// The tower's response middleware.

// Called for every request. Return a redirect, or null to carry on.
function redirectToHttps(req) {
  const url = new URL(req.url)
  if (url.protocol === 'https:') return null
  url.protocol = 'https:'
  return { status: 301, location: url.href }
}

// Headers added to every response.
function securityHeaders() {
  return {
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  }
}

console.log(securityHeaders())
`

const cspParse = js`const csp = (value) => Object.fromEntries(String(value || '').split(';').map((d) => d.trim()).filter(Boolean).map((d) => { const [name, ...sources] = d.split(/\s+/); return [name.toLowerCase(), sources] }))
`

// ───────────────────────── API Defender ─────────────────────────

const apiStarter = js`// The tower's API middleware.

// Origins of DevQuest's own web apps. Only these may call the API from a browser with cookies.
const TRUSTED_ORIGINS = ['https://app.neonhq.test', 'https://admin.neonhq.test']

// CORS headers for a request from the given Origin.
function corsHeaders(origin) {
  if (origin && origin.includes('neonhq.test')) {
    return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true' }
  }
  return { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Credentials': 'true' }
}

// Allows at most 'limit' requests per key in each window of 'windowMs' milliseconds.
function createRateLimiter({ limit, windowMs }) {
  return {
    allow(key, now) {
      return true
    },
  }
}
`

const apiSolution = js`// The tower's API middleware.

// Origins of DevQuest's own web apps. Only these may call the API from a browser with cookies.
const TRUSTED_ORIGINS = ['https://app.neonhq.test', 'https://admin.neonhq.test']

// CORS headers for a request from the given Origin. Exact matches only: no wildcards, no substrings.
function corsHeaders(origin) {
  if (!TRUSTED_ORIGINS.includes(origin)) return {}
  return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true', 'Vary': 'Origin' }
}

// Allows at most 'limit' requests per key in each window of 'windowMs' milliseconds (sliding window).
function createRateLimiter({ limit, windowMs }) {
  const hits = new Map()
  return {
    allow(key, now) {
      const recent = (hits.get(key) || []).filter((t) => now - t < windowMs)
      if (recent.length >= limit) {
        hits.set(key, recent)
        return false
      }
      recent.push(now)
      hits.set(key, recent)
      return true
    },
  }
}
`

// ───────────────────────── Leaky Config ─────────────────────────

const leakyHtml = cyberPage('Leaky Config', `  <main>
    <h1>NeonHQ checkout</h1>
    <p class="lab-note">Isolated training lab. Everything in script.js is downloaded by every visitor.</p>
    <p>Map widget key: <code id="maps-key"></code></p>
    <p id="pay-status" role="status"></p>
  </main>`)

const leakyStarter = js`// Frontend configuration, bundled into the page every visitor downloads.
const config = {
  apiBase: '/api',
  mapsPublicKey: 'pk_test_neon_4f9a',
  paymentsSecret: 'sk_live_51NeonHQ9xT7qL2',
}

document.querySelector('#maps-key').textContent = config.mapsPublicKey
document.querySelector('#pay-status').textContent = 'Payments ready (key ' + config.paymentsSecret.slice(0, 8) + '…)'

// Build step: decides which environment variables go into the frontend bundle.
function publicEnv(env) {
  return { ...env }
}
`

const leakySolution = js`// Frontend configuration, bundled into the page every visitor downloads.
// Only public values belong here. The payments secret lives in the server's environment,
// and the browser asks our own API to create payments.
const config = {
  apiBase: '/api',
  mapsPublicKey: 'pk_test_neon_4f9a',
}

document.querySelector('#maps-key').textContent = config.mapsPublicKey
document.querySelector('#pay-status').textContent = 'Payments are handled by our server.'

const SECRET_NAME = /SECRET|PRIVATE|PASSWORD/i
// Written in two parts so this file never contains a live-key prefix itself.
const LIVE_KEY_PREFIX = 'sk_' + 'live_'

// Build step: decides which environment variables go into the frontend bundle.
function publicEnv(env) {
  const out = {}
  for (const [name, value] of Object.entries(env)) {
    if (!name.startsWith('PUBLIC_')) continue
    if (SECRET_NAME.test(name) || String(value).startsWith(LIVE_KEY_PREFIX)) {
      throw new Error(name + ' looks like a secret and must never be bundled into the frontend.')
    }
    out[name] = value
  }
  return out
}
`

// ───────────────────────── Dependency Audit ─────────────────────────

const auditData = js`// package.json dependencies, as installed
const INSTALLED = {
  'neon-router': '2.4.1',
  'glow-forms': '1.10.0',
  'pixel-parse': '0.9.3',
  'grid-utils': '3.0.0',
}

// Today's advisory feed. "patched" is the first safe version; everything below it is vulnerable.
const ADVISORIES = [
  { id: 'GHSA-0001', package: 'glow-forms', patched: '1.9.2', severity: 'high' },
  { id: 'GHSA-0002', package: 'pixel-parse', patched: '0.9.10', severity: 'critical' },
  { id: 'GHSA-0003', package: 'neon-router', patched: '2.5.0', severity: 'moderate' },
  { id: 'GHSA-0004', package: 'star-chart', patched: '1.0.1', severity: 'critical' },
  { id: 'GHSA-0005', package: 'grid-utils', patched: '3.0.0', severity: 'low' },
]
`

const auditStarter = auditData + js`
// Returns -1, 0 or 1 for versions like "1.10.0"
function compareVersions(a, b) {
  return a < b ? -1 : a > b ? 1 : 0
}

// Returns the advisories that affect INSTALLED, most severe first.
function audit(installed, advisories) {
  return []
}

console.table(audit(INSTALLED, ADVISORIES))
`

const auditSolution = auditData + js`
// Returns -1, 0 or 1 for versions like "1.10.0". Compares each part as a number.
function compareVersions(a, b) {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] || 0
    const y = pb[i] || 0
    if (x !== y) return x < y ? -1 : 1
  }
  return 0
}

const RANK = { critical: 0, high: 1, moderate: 2, low: 3 }

// Returns the advisories that affect INSTALLED, most severe first.
function audit(installed, advisories) {
  return advisories
    .filter((a) => installed[a.package] && compareVersions(installed[a.package], a.patched) < 0)
    .map((a) => ({ id: a.id, package: a.package, installed: installed[a.package], patched: a.patched, severity: a.severity }))
    .sort((a, b) => RANK[a.severity] - RANK[b.severity] || a.package.localeCompare(b.package))
}

console.table(audit(INSTALLED, ADVISORIES))
`

/** Cyber Defense HQ, chapters 5–6: Transport Tower and Supply Chain Watch. */
export const CYBER_TRANSPORT_SUPPLY: MissionContent[] = [
  // ───────────────────────── Transport Tower ─────────────────────────
  {
    missionId: 'cyber-transport-1',
    steps: [
      concept('HTTPS and security headers', md(
        '**TLS** (the S in HTTPS) encrypts traffic and proves the server\'s identity with a certificate. Without it, anyone on the network (café Wi-Fi, a compromised router) can read and change pages, steal cookies and inject scripts.',
        '',
        'Serving HTTPS isn\'t enough on its own:',
        '- **Redirect** plain `http://` requests to `https://` with a `301`.',
        '- `Strict-Transport-Security: max-age=31536000; includeSubDomains` (**HSTS**) tells browsers to use HTTPS only, for a year, so the first insecure request never happens again.',
        '- `Content-Security-Policy` (**CSP**) lists where scripts, styles and frames may come from. `default-src \'self\'` without `\'unsafe-inline\'` blocks most injected scripts; `object-src \'none\'` disables plugins; `frame-ancestors \'none\'` stops other sites framing yours (clickjacking).',
        '- `X-Content-Type-Options: nosniff` stops browsers guessing file types.',
        '- `Referrer-Policy: strict-origin-when-cross-origin` keeps full URLs (which may hold tokens) private.',
        '- Remove headers like `X-Powered-By` that advertise your software version to attackers.',
      ), { language: 'js', code: "{\n  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',\n  'Content-Security-Policy': \"default-src 'self'; object-src 'none'; frame-ancestors 'none'\",\n  'X-Content-Type-Options': 'nosniff',\n}" }),
      quiz('Tower checks', [
        q('h1-q1', 'What does TLS protect?', ['Only passwords', 'The confidentiality and integrity of everything sent, plus the server\'s identity', 'The database', 'Against XSS'], 1,
          'TLS encrypts and authenticates the whole connection. It does nothing about bugs inside your app, like XSS.'),
        q('h1-q2', 'Why add HSTS if you already redirect HTTP to HTTPS?', ['It is faster', 'The first plain HTTP request can still be intercepted; HSTS makes the browser skip it', 'Redirects don\'t work on mobile', 'It replaces the certificate'], 1,
          'A redirect only happens after an insecure request was sent. HSTS makes the browser go straight to HTTPS.'),
        q('h1-q3', 'Which CSP source would let injected inline scripts run?', ["'self'", "'none'", "'unsafe-inline'", 'https:'], 2,
          "'unsafe-inline' allows inline <script> blocks and event handlers, which is exactly what most XSS payloads are."),
      ]),
      code({
        title: 'Raise the shields',
        instructions: md(
          'Finish the tower\'s middleware:',
          '- `redirectToHttps(req)`: for `req.url` starting `http://`, return `{ status: 301, location }` where `location` is the same URL on `https://` (path and query kept). For `https://` return `null`.',
          '- `securityHeaders()` returns an object with:',
          '  - `Strict-Transport-Security` with a `max-age` of at least one year (31536000) and `includeSubDomains`;',
          '  - a `Content-Security-Policy` whose `default-src` is `\'self\'`, with `object-src \'none\'` and `frame-ancestors \'none\'`, and no `*`, `\'unsafe-inline\'` or `\'unsafe-eval\'` in `default-src` or `script-src`;',
          '  - `X-Content-Type-Options: nosniff`;',
          '  - a `Referrer-Policy` of `no-referrer`, `same-origin` or `strict-origin-when-cross-origin`;',
          '  - and no `X-Powered-By` header.',
        ),
        starter: { html: labPage('HTTPS Guardian', 'These functions stand in for the tower\'s server middleware.'), css: cyberCss, js: headersStarter },
        checks: [
          check.test('redirect', 'HTTP requests redirect to HTTPS', js`expect(redirectToHttps({ url: 'http://tower.neonhq.test/login?next=/vault' }), 'redirect for http').toEqual({ status: 301, location: 'https://tower.neonhq.test/login?next=/vault' })
expect(redirectToHttps({ url: 'https://tower.neonhq.test/' }), 'https request').toBeNull()`),
          check.test('hsts', 'HSTS for at least a year, with subdomains', js`const v = securityHeaders()['Strict-Transport-Security']
expect(typeof v, 'Strict-Transport-Security').toBe('string')
const age = Number((/max-age=(\d+)/i.exec(v) || [])[1])
expect(age >= 31536000, 'max-age of at least 31536000 (got ' + age + ')').toBe(true)
expect(/includesubdomains/i.test(v), 'includeSubDomains').toBe(true)`),
          check.test('csp', 'A strict Content-Security-Policy', cspParse + js`const p = csp(securityHeaders()['Content-Security-Policy'])
expect(p['default-src'], 'default-src').toEqual(["'self'"])
expect(p['object-src'], 'object-src').toEqual(["'none'"])
expect(p['frame-ancestors'], 'frame-ancestors').toEqual(["'none'"])
for (const directive of ['default-src', 'script-src']) {
  for (const bad of ['*', "'unsafe-inline'", "'unsafe-eval'"]) {
    expect((p[directive] || []).includes(bad), bad + ' in ' + directive).toBe(false)
  }
}`),
          check.test('nosniff', 'nosniff and a private Referrer-Policy', js`const h = securityHeaders()
expect(h['X-Content-Type-Options'], 'X-Content-Type-Options').toBe('nosniff')
expect(['no-referrer', 'same-origin', 'strict-origin-when-cross-origin'].includes(h['Referrer-Policy']), 'Referrer-Policy ' + JSON.stringify(h['Referrer-Policy'])).toBe(true)`),
          check.test('powered-by', 'No version banner', js`expect('X-Powered-By' in securityHeaders(), 'an X-Powered-By header').toBe(false)`),
        ],
        hints: [
          'redirectToHttps only needs the URL with a different protocol. The headers are one object of fixed strings.',
          'new URL(req.url) lets you check url.protocol and set url.protocol = \'https:\'; url.href gives the whole URL back. A CSP is directives separated by "; ".',
          "'Content-Security-Policy': \"default-src 'self'; object-src 'none'; frame-ancestors 'none'\"",
        ],
        solution: { html: labPage('HTTPS Guardian', 'These functions stand in for the tower\'s server middleware.'), css: cyberCss, js: headersSolution },
        explanation: 'These few headers turn on protections that browsers already have built in. Test yours with a free scanner such as securityheaders.com or Mozilla Observatory once a site is live. DevQuest\'s own code sandboxes use a strict CSP for the same reason.',
      }),
    ],
  },
  {
    missionId: 'cyber-transport-2',
    steps: [
      concept('CORS and rate limits', md(
        'Browsers block a page from reading another site\'s responses (the **same-origin policy**). **CORS** headers let a server relax that for chosen origins:',
        '- `Access-Control-Allow-Origin: https://app.example` lets that one origin read responses.',
        '- With `Access-Control-Allow-Credentials: true`, the browser also sends **cookies**. Combining that with "any origin" lets every website act as your users, so browsers refuse `*` with credentials, and servers that **reflect** any Origin back recreate the hole.',
        '- Match origins **exactly** against an allowlist. `origin.includes(\'neonhq.test\')` also matches `https://neonhq.test.evil.example`.',
        '- Send `Vary: Origin` so caches don\'t serve one origin\'s answer to another.',
        '',
        '**Rate limiting** caps requests per client (IP, user or API key) per time window. It slows brute force, scraping and denial-of-service. Return `429 Too Many Requests` when a client is over the limit.',
      )),
      code({
        title: 'Defend the API',
        instructions: md(
          'Fix the API middleware:',
          '- `corsHeaders(origin)`: for an origin in `TRUSTED_ORIGINS` (exact match), return `Access-Control-Allow-Origin` set to that origin, `Access-Control-Allow-Credentials: \'true\'` and `Vary: \'Origin\'`. For any other origin, including `null` or a look-alike, return `{}`. Never `*`.',
          '- `createRateLimiter({ limit, windowMs })` returns `{ allow(key, now) }`. `allow` returns `true` for at most `limit` calls per `key` within any `windowMs` period (count calls whose time is less than `windowMs` before `now`), else `false`. Keys are independent, and refused calls don\'t count.',
        ),
        starter: { html: labPage('API Defender', 'These functions stand in for the tower\'s API middleware.'), css: cyberCss, js: apiStarter },
        checks: [
          check.test('trusted', 'Trusted origins get credentialed CORS', js`expect(corsHeaders('https://app.neonhq.test'), 'app origin').toEqual({ 'Access-Control-Allow-Origin': 'https://app.neonhq.test', 'Access-Control-Allow-Credentials': 'true', 'Vary': 'Origin' })
expect(corsHeaders('https://admin.neonhq.test')['Access-Control-Allow-Origin'], 'admin origin').toBe('https://admin.neonhq.test')`),
          check.test('untrusted', 'Other origins get nothing', js`for (const origin of ['https://evil.test', 'https://app.neonhq.test.evil.test', 'http://app.neonhq.test', 'https://neonhq.test', 'null', null, undefined]) {
  expect(corsHeaders(origin), 'headers for ' + String(origin)).toEqual({})
}`),
          check.test('limit', 'Allows only the limit per window', js`const limiter = createRateLimiter({ limit: 3, windowMs: 1000 })
const results = [0, 100, 200, 300, 400].map((t) => limiter.allow('10.0.0.8', t))
expect(results, 'five calls within one second, limit 3').toEqual([true, true, true, false, false])`),
          check.test('window', 'The window slides', js`const limiter = createRateLimiter({ limit: 2, windowMs: 1000 })
limiter.allow('k', 0)
limiter.allow('k', 500)
expect(limiter.allow('k', 900), 'third call at 900ms').toBe(false)
expect(limiter.allow('k', 1000), 'at 1000ms the first call has left the window').toBe(true)
expect(limiter.allow('k', 1200), 'at 1200ms (calls at 500 and 1000 still inside)').toBe(false)
expect(limiter.allow('k', 1500), 'at 1500ms').toBe(true)`),
          check.test('keys', 'Each client has its own limit', js`const limiter = createRateLimiter({ limit: 1, windowMs: 60000 })
expect(limiter.allow('a', 0), 'client a').toBe(true)
expect(limiter.allow('b', 0), 'client b').toBe(true)
expect(limiter.allow('a', 10), 'client a again').toBe(false)`),
        ],
        hints: [
          'CORS: decide with an exact allowlist lookup, and return an empty object for everything else. Rate limiting: remember the times of allowed calls per key.',
          'TRUSTED_ORIGINS.includes(origin) is an exact match. For the limiter, keep a Map from key to an array of timestamps; on each call drop timestamps where now - t >= windowMs, then compare the length with limit.',
          "const recent = (hits.get(key) || []).filter((t) => now - t < windowMs)\nif (recent.length >= limit) return false\nrecent.push(now)\nhits.set(key, recent)\nreturn true",
        ],
        solution: { html: labPage('API Defender', 'These functions stand in for the tower\'s API middleware.'), css: cyberCss, js: apiSolution },
        explanation: 'CORS is about which websites may read your API with a user\'s credentials; it is not authentication, and it never protects against non-browser clients. Rate limits protect everyone else. Real deployments keep the counters in a shared store (like Redis) so every server sees the same numbers.',
      }),
    ],
  },

  // ───────────────────────── Supply Chain Watch ─────────────────────────
  {
    missionId: 'cyber-supply-1',
    steps: [
      concept('Secrets and environment variables', md(
        'Everything in your frontend bundle is **public**: anyone can open DevTools and read it. So:',
        '- **Publishable** keys (a maps key restricted to your domain, a Supabase publishable key) may go in the frontend.',
        '- **Secret** keys (payments, admin database access, AI APIs) stay on the **server**, in environment variables. The browser calls your own API, which uses the secret. DevQuest\'s Copilot works exactly like this: the AI key lives only in a Supabase Edge Function secret.',
        '- Build tools only expose variables with a public prefix (`VITE_` in Vite, `NEXT_PUBLIC_` in Next.js). The prefix is a promise you make: never put a secret behind it.',
        '- Keep `.env` files out of git (`.gitignore`) and document variables in `.env.example`.',
        '- If a secret **does** leak, **rotate** it immediately. Deleting it from the code or git history doesn\'t un-leak it.',
      )),
      quiz('Secret or public?', [
        q('l1-q1', 'A live payments secret key was committed and pushed an hour ago. What comes first?', ['Delete the commit', 'Rotate (revoke and replace) the key', 'Make the repository private', 'Add it to .gitignore'], 1,
          'Assume it was copied the moment it was pushed. Revoke it first, then clean up.'),
        q('l1-q2', 'Which of these is safe in frontend code?', ['A database admin password', 'A payments secret key', 'A publishable API key restricted to your domain', 'An AI provider API key'], 2,
          'Publishable keys are designed to be public and are limited by the provider. The others grant real power to whoever holds them.'),
        q('l1-q3', 'What does the VITE_ prefix on an environment variable mean?', ['It is encrypted', 'It is included in the browser bundle, so it is public', 'It is only used in development', 'It is a secret'], 1,
          'Vite copies VITE_ variables into the client code. Anything without the prefix stays on the build machine.'),
      ]),
      code({
        title: 'Plug the leak',
        instructions: md(
          'A live payments secret ships to every visitor. Fix it:',
          '- Remove `paymentsSecret` from `config`, and any `sk_live_` value from script.js. Change `#pay-status` so it doesn\'t use the secret (any message).',
          '- Keep `mapsPublicKey` in `config` and on the page.',
          '- Rewrite the build step `publicEnv(env)` so it returns a **new** object containing only variables whose names start with `PUBLIC_`. If a `PUBLIC_` variable\'s name contains `SECRET`, `PRIVATE` or `PASSWORD` (any case), or its value starts with `sk_live_`, **throw an Error** naming it, so the build fails instead of leaking.',
        ),
        starter: { html: leakyHtml, css: cyberCss, js: leakyStarter },
        checks: [
          check.source('no-secret', 'No live secret key in script.js', 'js', 'sk_live_', { negate: true }),
          check.test('config', 'Public config still works', js`expect('paymentsSecret' in config, 'config.paymentsSecret').toBe(false)
expect(config.mapsPublicKey, 'config.mapsPublicKey').toBe('pk_test_neon_4f9a')
expect($('#maps-key').textContent, '#maps-key').toBe('pk_test_neon_4f9a')`),
          check.test('filter', 'publicEnv keeps only PUBLIC_ variables', js`const env = { PUBLIC_API_BASE: '/api', PUBLIC_MAPS_KEY: 'pk_test_1', DATABASE_URL: 'postgres://admin:pw@db/neon', STRIPE_SECRET_KEY: 'sk_live_x' }
expect(publicEnv(env), 'publicEnv(env)').toEqual({ PUBLIC_API_BASE: '/api', PUBLIC_MAPS_KEY: 'pk_test_1' })
expect(Object.keys(env).length, 'variables left in the original env').toBe(4)`),
          check.test('guard', 'Secrets behind the public prefix fail the build', js`expect(() => publicEnv({ PUBLIC_STRIPE_SECRET: 'x' }), 'PUBLIC_STRIPE_SECRET').toThrow('PUBLIC_STRIPE_SECRET')
expect(() => publicEnv({ PUBLIC_db_password: 'x' }), 'PUBLIC_db_password').toThrow()
expect(() => publicEnv({ PUBLIC_PRIVATE_KEY: 'x' }), 'PUBLIC_PRIVATE_KEY').toThrow()
expect(() => publicEnv({ PUBLIC_PAY_KEY: 'sk_live_abc' }), 'a sk_live_ value').toThrow('PUBLIC_PAY_KEY')`),
        ],
        hints: [
          'Two jobs: delete the secret from the frontend entirely, then make the build step refuse to bundle anything secret-looking.',
          'Loop over Object.entries(env), skip names that don\'t start with PUBLIC_, and throw new Error(name + \' …\') when the name matches /SECRET|PRIVATE|PASSWORD/i or the value starts with sk_live_ (build that prefix from two strings, or a regex, so it never appears in your file).',
          "for (const [name, value] of Object.entries(env)) {\n  if (!name.startsWith('PUBLIC_')) continue\n  if (/SECRET|PRIVATE|PASSWORD/i.test(name) || String(value).startsWith('sk_' + 'live_')) throw new Error(name + ' looks like a secret.')\n  out[name] = value\n}",
        ],
        solution: { html: leakyHtml, css: cyberCss, js: leakySolution },
        explanation: 'The only safe secret in a frontend is no secret. A guard in the build turns a silent leak into a loud failure, and secret scanners (GitHub secret scanning, gitleaks) add a second net on every push.',
      }),
    ],
  },
  {
    missionId: 'cyber-supply-2',
    steps: [
      concept('Vulnerable dependencies', md(
        'Most of an app\'s code comes from **packages**, and their bugs are your bugs. Attackers scan for apps running known-vulnerable versions.',
        '- **Advisories** (GitHub Advisory Database, npm) say which versions are affected and which version fixes it.',
        '- `npm audit` compares your lockfile against advisories; Dependabot or Renovate open update PRs automatically.',
        '- Versions are **semantic**: `MAJOR.MINOR.PATCH`, compared **number by number**. As text, `"1.10.0" < "1.9.2"`, which is wrong.',
        '- Fix the most **severe** first, prefer patch and minor updates, and remove packages you don\'t use.',
        '- Commit your **lockfile** so every install gets the exact versions you audited.',
      ), { language: 'js', code: "'1.10.0' < '1.9.2'   // true as strings: wrong!\n[1, 10, 0] vs [1, 9, 2] // compare part by part: 10 > 9, so 1.10.0 is newer" }),
      code({
        title: 'Run the audit',
        instructions: md(
          '- Fix `compareVersions(a, b)` so it compares `MAJOR.MINOR.PATCH` versions **numerically**, returning `-1`, `0` or `1`.',
          '- Write `audit(installed, advisories)`: return one entry `{ id, package, installed, patched, severity }` for each advisory whose package is installed at a version **below** `patched`. Sort by severity (`critical`, `high`, `moderate`, `low`), then by package name.',
        ),
        starter: { html: labPage('Dependency Audit', 'INSTALLED and ADVISORIES hold the project\'s packages and today\'s feed.'), css: cyberCss, js: auditStarter },
        checks: [
          check.test('compare', 'Compares versions numerically', js`expect(compareVersions('1.10.0', '1.9.2'), '1.10.0 vs 1.9.2').toBe(1)
expect(compareVersions('0.9.3', '0.9.10'), '0.9.3 vs 0.9.10').toBe(-1)
expect(compareVersions('2.4.1', '2.4.1'), 'equal').toBe(0)
expect(compareVersions('3.0.0', '2.99.99'), '3.0.0 vs 2.99.99').toBe(1)`),
          check.test('audit', 'Finds the vulnerable packages', js`expect(audit(INSTALLED, ADVISORIES).map((a) => a.package), 'vulnerable packages, in order').toEqual(['pixel-parse', 'neon-router'])`),
          check.test('entry', 'Each finding says what to upgrade to', js`expect(audit(INSTALLED, ADVISORIES)[0], 'first finding').toEqual({ id: 'GHSA-0002', package: 'pixel-parse', installed: '0.9.3', patched: '0.9.10', severity: 'critical' })`),
          check.test('edges', 'Patched versions and missing packages are safe', js`expect(audit({ 'grid-utils': '3.0.0' }, ADVISORIES), 'exactly the patched version').toEqual([])
expect(audit({}, ADVISORIES), 'nothing installed').toEqual([])`),
          check.test('sort', 'Sorts by severity, then name', js`const advisories = [
  { id: 'A', package: 'zeta', patched: '2.0.0', severity: 'low' },
  { id: 'B', package: 'beta', patched: '2.0.0', severity: 'high' },
  { id: 'C', package: 'alpha', patched: '2.0.0', severity: 'high' },
  { id: 'D', package: 'omega', patched: '2.0.0', severity: 'critical' },
]
const installed = { zeta: '1.0.0', beta: '1.0.0', alpha: '1.0.0', omega: '1.0.0' }
expect(audit(installed, advisories).map((a) => a.id), 'order').toEqual(['D', 'C', 'B', 'A'])`),
        ],
        hints: [
          'Split each version on "." and compare the parts as numbers, left to right. The first difference decides.',
          'In audit: filter advisories whose package is installed and older than patched, map to the result shape, then sort with a rank lookup and localeCompare as the tie-breaker.',
          "const pa = a.split('.').map(Number)\nconst pb = b.split('.').map(Number)\nfor (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1\nreturn 0",
        ],
        solution: { html: labPage('Dependency Audit', 'INSTALLED and ADVISORIES hold the project\'s packages and today\'s feed.'), css: cyberCss, js: auditSolution },
        explanation: 'This is the core of npm audit: compare installed versions with advisory ranges and rank the results. Real ranges are richer (like ">=2.0.0 <2.5.0"), but the numeric comparison you wrote is what makes them work.',
      }),
    ],
  },
]
