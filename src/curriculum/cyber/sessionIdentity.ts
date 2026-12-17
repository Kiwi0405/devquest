import type { MissionContent } from '../content'
import { check, code, concept, md, q, quiz } from '../builders'
import { cyberCss, js, labPage } from './shared'

// ───────────────────────── Cookie Armor ─────────────────────────

const cookieStarter = js`// Session handling for the NeonHQ portal.

function newSessionId() {
  return String(Math.floor(Math.random() * 1000000))
}

function sessionCookie(id) {
  return 'session=' + id
}

// Called after a correct password. sessions maps session id -> user id.
function login(sessions, currentId, userId) {
  sessions.set(currentId, userId)
  return currentId
}

const id = newSessionId()
console.log(id, sessionCookie(id))
`

const cookieSolution = js`// Session handling for the NeonHQ portal.

// 32 random bytes from the cryptographic generator, as 64 hex characters.
function newSessionId() {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

function sessionCookie(id) {
  return 'session=' + id + '; Path=/; Max-Age=3600; HttpOnly; Secure; SameSite=Lax'
}

// Called after a correct password. Never keep a session id from before login:
// an attacker may have planted it (session fixation).
function login(sessions, currentId, userId) {
  sessions.delete(currentId)
  const id = newSessionId()
  sessions.set(id, userId)
  return id
}

const id = newSessionId()
console.log(id, sessionCookie(id))
`

const cookieAttrs = js`const parse = (header) => {
  const [pair, ...attrs] = String(header).split(';').map((s) => s.trim())
  const out = { pair }
  for (const a of attrs) { const [k, v] = a.split('='); out[k.toLowerCase()] = v === undefined ? true : v }
  return out
}
`

// ───────────────────────── Forged Orders ─────────────────────────

const csrfSetup = js`// The bank's only real origin. Sessions map a session id to { userId, csrfToken }.
const ORIGIN = 'https://bank.neonhq.test'
const ledger = []

const sessions = new Map([
  ['s-nyx', { userId: 2, csrfToken: 'c7f1e9a2b4d6' }],
])
`

const csrfStarter = csrfSetup + js`
// POST /transfer. req = { method, origin, cookies: { session }, body: { to, amount, csrf } }
function handleTransfer(req) {
  const session = sessions.get(req.cookies.session)
  if (!session) return { status: 401 }
  ledger.push({ from: session.userId, to: req.body.to, amount: req.body.amount })
  return { status: 200 }
}

// What an evil page does: the browser attaches the bank cookie automatically.
console.log(handleTransfer({ method: 'POST', origin: 'https://evil.test', cookies: { session: 's-nyx' }, body: { to: 'mallory', amount: 5000 } }))
`

const csrfSolution = csrfSetup + js`
// Compares every character, so the time taken doesn't reveal how much of a guess was right.
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

// POST /transfer. req = { method, origin, cookies: { session }, body: { to, amount, csrf } }
function handleTransfer(req) {
  if (req.method !== 'POST') return { status: 405 }
  const session = sessions.get(req.cookies && req.cookies.session)
  if (!session) return { status: 401 }
  if (req.origin !== ORIGIN) return { status: 403 }
  const body = req.body || {}
  if (!safeEqual(body.csrf, session.csrfToken)) return { status: 403 }
  const amount = body.amount
  if (typeof amount !== 'number' || !Number.isInteger(amount) || amount <= 0 || amount > 10000) return { status: 400 }
  ledger.push({ from: session.userId, to: body.to, amount })
  return { status: 200 }
}

// What an evil page does: the browser attaches the bank cookie automatically.
console.log(handleTransfer({ method: 'POST', origin: 'https://evil.test', cookies: { session: 's-nyx' }, body: { to: 'mallory', amount: 5000 } }))
`

const csrfReq = js`const req = (over = {}, body = {}) => ({ method: 'POST', origin: 'https://bank.neonhq.test', cookies: { session: 's-nyx' }, ...over, body: { to: 'rio', amount: 50, csrf: 'c7f1e9a2b4d6', ...body } })
`

// ───────────────────────── Authentication Guardian ─────────────────────────

const hashStarter = js`// The vault's password storage. Passwords are stored exactly as typed!

async function hashPassword(password) {
  return password
}

async function verifyPassword(password, stored) {
  return password === stored
}

hashPassword('hunter2').then((stored) => console.log('stored:', stored))
`

const hashCore = js`const ITERATIONS = 100000
const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
const fromHex = (hex) => new Uint8Array(hex.match(/../g).map((h) => parseInt(h, 16)))

async function derive(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, key, 256)
  return new Uint8Array(bits)
}

// Stored format: pbkdf2$<iterations>$<salt hex>$<hash hex>
async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derive(password, salt, ITERATIONS)
  return 'pbkdf2$' + ITERATIONS + '$' + toHex(salt) + '$' + toHex(hash)
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

async function verifyPassword(password, stored) {
  const [scheme, iterations, saltHex, hashHex] = String(stored).split('$')
  if (scheme !== 'pbkdf2' || !saltHex || !hashHex) return false
  const hash = await derive(password, fromHex(saltHex), Number(iterations))
  return safeEqual(toHex(hash), hashHex)
}
`

const hashSolution = js`// The vault's password storage: salted PBKDF2-SHA256 from the browser's Web Crypto API.
` + hashCore + js`
hashPassword('hunter2').then((stored) => console.log('stored:', stored))
`

const authStarter = js`// Password hashing is done (from the previous step). Now the login flow.
` + hashCore + js`
function createAuth() {
  const users = new Map()
  return {
    users,
    async register(username, password) {
      users.set(username, password)
    },
    async login(username, password) {
      if (!users.has(username)) return { ok: false, error: 'No account called ' + username + '.' }
      if (users.get(username) !== password) return { ok: false, error: 'Wrong password.' }
      return { ok: true }
    },
  }
}
`

const authSolution = js`// Password hashing is done (from the previous step). Now the login flow.
` + hashCore + js`
const GENERIC = 'Invalid username or password.'
const LOCKED = 'Too many attempts. Try again later.'
const MAX_FAILURES = 5

function createAuth() {
  const users = new Map()
  const failures = new Map()
  return {
    users,
    async register(username, password) {
      users.set(username, await hashPassword(password))
    },
    async login(username, password) {
      if ((failures.get(username) || 0) >= MAX_FAILURES) return { ok: false, error: LOCKED }
      const stored = users.get(username)
      const ok = stored ? await verifyPassword(password, stored) : false
      if (!ok) {
        failures.set(username, (failures.get(username) || 0) + 1)
        return { ok: false, error: GENERIC }
      }
      failures.delete(username)
      return { ok: true }
    },
  }
}
`

// ───────────────────────── Locked Doors ─────────────────────────

const doorsSetup = js`const USERS = {
  ada: { id: 1, role: 'admin' },
  nyx: { id: 2, role: 'member' },
  rio: { id: 3, role: 'member' },
}
const invoices = [
  { id: 101, ownerId: 2, amount: 120 },
  { id: 102, ownerId: 3, amount: 80 },
  { id: 103, ownerId: 2, amount: 45 },
]
const accounts = new Set([1, 2, 3])
`

const doorsStarter = doorsSetup + js`
// GET /invoices/:id. user is the signed-in user (null if nobody is).
function getInvoice(user, id) {
  const invoice = invoices.find((i) => i.id === id)
  return invoice ? { status: 200, body: invoice } : { status: 404 }
}

// GET /invoices
function listInvoices(user) {
  return { status: 200, body: invoices }
}

// DELETE /users/:id
function deleteUser(user, targetId) {
  if (!user) return { status: 401 }
  accounts.delete(targetId)
  return { status: 200 }
}

console.log(getInvoice(USERS.rio, 101))
`

const doorsSolution = doorsSetup + js`
const canSee = (user, invoice) => user.role === 'admin' || invoice.ownerId === user.id

// GET /invoices/:id. user is the signed-in user (null if nobody is).
function getInvoice(user, id) {
  if (!user) return { status: 401 }
  const invoice = invoices.find((i) => i.id === id)
  // "Not found" for other people's invoices too, so ids can't be probed.
  if (!invoice || !canSee(user, invoice)) return { status: 404 }
  return { status: 200, body: invoice }
}

// GET /invoices
function listInvoices(user) {
  if (!user) return { status: 401 }
  return { status: 200, body: invoices.filter((i) => canSee(user, i)) }
}

// DELETE /users/:id
function deleteUser(user, targetId) {
  if (!user) return { status: 401 }
  if (user.role !== 'admin') return { status: 403 }
  accounts.delete(targetId)
  return { status: 200 }
}

console.log(getInvoice(USERS.rio, 101))
`

/** Cyber Defense HQ, chapters 3–4: Session Shield and Identity Vault. */
export const CYBER_SESSION_IDENTITY: MissionContent[] = [
  // ───────────────────────── Session Shield ─────────────────────────
  {
    missionId: 'cyber-session-1',
    steps: [
      concept('Sessions and cookies', md(
        'After login, the server gives the browser a **session id** in a cookie. Whoever holds that id **is** the user, so it must be impossible to guess and hard to steal.',
        '- **Unguessable**: use the cryptographic generator (`crypto.getRandomValues`), at least 128 bits. `Math.random()` is predictable.',
        '- `HttpOnly`: JavaScript can\'t read the cookie, so an XSS bug can\'t steal it.',
        '- `Secure`: only sent over HTTPS.',
        '- `SameSite=Lax` (or `Strict`): not sent with most cross-site requests, a strong defence against CSRF.',
        '- `Max-Age` and `Path=/`: a limited lifetime, sent across the whole site.',
        '',
        '**Session fixation**: if the session id from *before* login is kept, an attacker who planted that id in the victim\'s browser is logged in too. Always issue a fresh id on login (and on privilege changes) and delete the old one.',
      ), { language: 'js', code: "// Set-Cookie header for a session\n'session=8f3a…; Path=/; Max-Age=3600; HttpOnly; Secure; SameSite=Lax'" }),
      quiz('Cookie check', [
        q('s1-q1', 'An XSS bug runs document.cookie on your site. Which flag stops it reading the session cookie?', ['Secure', 'HttpOnly', 'SameSite', 'Path'], 1,
          'HttpOnly hides the cookie from JavaScript entirely. The browser still sends it with requests.'),
        q('s1-q2', 'Why is Math.random() a bad source of session ids?', ['It is too slow', 'Its output can be predicted from earlier values', 'It only returns integers', 'It is not available on servers'], 1,
          'Math.random is designed for speed, not secrecy. Use the platform\'s cryptographic generator.'),
      ]),
      code({
        title: 'Forge the armour',
        instructions: md(
          'Harden the portal\'s session handling:',
          '- `newSessionId()` returns **64 lowercase hex characters** from 32 bytes of `crypto.getRandomValues`.',
          '- `sessionCookie(id)` returns a `Set-Cookie` value starting `session=<id>` with `Path=/`, a `Max-Age` of at most one day (86400), `HttpOnly`, `Secure` and `SameSite=Lax` or `Strict`.',
          '- `login(sessions, currentId, userId)` prevents session fixation: delete `currentId` from the `sessions` Map, store `userId` under a **new** id, and return that new id.',
        ),
        starter: { html: labPage('Cookie Armor', 'These functions stand in for the portal\'s session code.'), css: cyberCss, js: cookieStarter },
        checks: [
          check.test('format', 'Session ids are 64 hex characters', js`const id = newSessionId()
expect(id, 'newSessionId()').toMatch(/^[0-9a-f]{64}$/)`),
          check.test('unique', 'Session ids don\'t repeat', js`const ids = new Set(Array.from({ length: 200 }, () => newSessionId()))
expect(ids.size, 'unique ids out of 200').toBe(200)`),
          check.source('csprng', 'Uses crypto.getRandomValues', 'js', 'crypto\\.getRandomValues\\s*\\('),
          check.test('flags', 'The cookie is HttpOnly, Secure and SameSite', cookieAttrs + js`const c = parse(sessionCookie('abc123'))
expect(c.pair, 'name=value').toBe('session=abc123')
expect(c.httponly, 'HttpOnly').toBe(true)
expect(c.secure, 'Secure').toBe(true)
expect(String(c.samesite).toLowerCase(), 'SameSite').toMatch(/^(lax|strict)$/)
expect(c.path, 'Path').toBe('/')
const age = Number(c['max-age'])
expect(age > 0 && age <= 86400, 'Max-Age between 1 second and 1 day').toBe(true)`),
          check.test('fixation', 'Login issues a fresh session id', js`const sessions = new Map([['planted-by-attacker', null]])
const id = login(sessions, 'planted-by-attacker', 7)
expect(id === 'planted-by-attacker', 'kept the planted id').toBe(false)
expect(sessions.has('planted-by-attacker'), 'the old id still in sessions').toBe(false)
expect(sessions.get(id), 'user stored under the new id').toBe(7)
expect(id, 'the new id').toMatch(/^[0-9a-f]{64}$/)`),
        ],
        hints: [
          'Three separate fixes: a cryptographically random id, the right cookie attributes, and a brand new id whenever someone logs in.',
          'crypto.getRandomValues(new Uint8Array(32)) gives 32 random bytes. Turn each into two hex digits with b.toString(16).padStart(2, \'0\'). Cookie attributes are joined with "; ".',
          "return 'session=' + id + '; Path=/; Max-Age=3600; HttpOnly; Secure; SameSite=Lax'",
        ],
        solution: { html: labPage('Cookie Armor', 'These functions stand in for the portal\'s session code.'), css: cyberCss, js: cookieSolution },
        explanation: 'A strong random id can\'t be guessed, HttpOnly keeps it out of reach of injected scripts, Secure and SameSite control where it travels, and rotating it on login defeats fixation. Most frameworks do this for you, as long as you turn the flags on.',
      }),
    ],
  },
  {
    missionId: 'cyber-session-2',
    steps: [
      concept('Cross-site request forgery (CSRF)', md(
        'Browsers attach cookies to requests **automatically**, even when another website triggers the request. An evil page can submit a hidden form to `bank.example/transfer`, and the bank sees a valid session cookie.',
        '',
        'Defences, best used together:',
        '1. **SameSite cookies** (`Lax`/`Strict`) stop most cross-site sending.',
        '2. A **CSRF token**: a random value tied to the session, included in every form. The evil page can\'t read it, so it can\'t send it.',
        '3. **Check the `Origin` header** on state-changing requests and reject other sites.',
        '4. Never change state on **GET**. Links and images make GET requests from anywhere.',
        '',
        'Compare secrets with a **constant-time** function, so the response time doesn\'t leak how many characters of a guess were right.',
      ), { language: 'html', code: '<!-- on evil.test -->\n<form action="https://bank.neonhq.test/transfer" method="POST">\n  <input name="to" value="mallory"><input name="amount" value="5000">\n</form>\n<script>document.forms[0].submit()</script>' }),
      code({
        title: 'Stop the forged orders',
        instructions: md(
          '`handleTransfer(req)` moves money for anyone holding a session cookie. Fix it so that, in this order:',
          '- a method other than `POST` gets status `405`;',
          '- no valid session gets `401`;',
          '- an `origin` other than `ORIGIN` (including a missing one) gets `403`;',
          '- a `body.csrf` that doesn\'t match the session\'s `csrfToken` gets `403`. Compare with a constant-time `safeEqual(a, b)` that you write (false for different lengths or non-strings);',
          '- an `amount` that isn\'t a whole number from 1 to 10000 gets `400`;',
          '- otherwise record the transfer in `ledger` and return `200`.',
          '',
          'Nothing may be added to `ledger` unless the transfer succeeds.',
        ),
        starter: { html: labPage('Forged Orders', 'handleTransfer() stands in for the bank\'s POST /transfer handler.'), css: cyberCss, js: csrfStarter },
        checks: [
          check.test('legit', 'A genuine transfer still works', csrfReq + js`const before = ledger.length
expect(handleTransfer(req()).status, 'status for a genuine transfer').toBe(200)
expect(ledger.length, 'ledger entries').toBe(before + 1)`),
          check.test('forged', 'Forged requests are refused', csrfReq + js`const before = ledger.length
expect(handleTransfer(req({ origin: 'https://evil.test' }, { csrf: undefined })).status, 'cookie only, from evil.test').toBe(403)
expect(handleTransfer(req({}, { csrf: 'guess' })).status, 'wrong CSRF token').toBe(403)
expect(handleTransfer(req({}, { csrf: undefined })).status, 'missing CSRF token').toBe(403)
expect(handleTransfer(req({ origin: 'https://evil.test' })).status, 'right token, wrong origin').toBe(403)
expect(handleTransfer(req({ origin: undefined })).status, 'missing origin').toBe(403)
expect(ledger.length, 'ledger entries after forged requests').toBe(before)`),
          check.test('get', 'GET can\'t move money', csrfReq + js`expect(handleTransfer(req({ method: 'GET' })).status, 'GET /transfer').toBe(405)`),
          check.test('session', 'No session means 401', csrfReq + js`expect(handleTransfer(req({ cookies: {} })).status, 'no cookie').toBe(401)
expect(handleTransfer(req({ cookies: { session: 'stolen-guess' } })).status, 'unknown session').toBe(401)`),
          check.test('amount', 'Amounts must be whole numbers from 1 to 10000', csrfReq + js`for (const amount of [-50, 0, 10.5, '100', 1e9]) {
  expect(handleTransfer(req({}, { amount })).status, 'amount ' + JSON.stringify(amount)).toBe(400)
}`),
          check.test('safe-equal', 'safeEqual compares secrets correctly', js`expect(safeEqual('c7f1e9', 'c7f1e9'), 'equal').toBe(true)
expect(safeEqual('c7f1e9', 'c7f1e8'), 'last character differs').toBe(false)
expect(safeEqual('c7f1e9', 'c7f1e'), 'different length').toBe(false)
expect(safeEqual('abc', undefined), 'undefined').toBe(false)`),
        ],
        hints: [
          'Work through the checks in the order given, returning early with the right status. The ledger push goes last.',
          'For safeEqual, return false unless both are strings of the same length, then XOR every pair of character codes into one number with |= and check it is 0 at the end.',
          "if (req.method !== 'POST') return { status: 405 }\nconst session = sessions.get(req.cookies && req.cookies.session)\nif (!session) return { status: 401 }\nif (req.origin !== ORIGIN) return { status: 403 }",
        ],
        solution: { html: labPage('Forged Orders', 'handleTransfer() stands in for the bank\'s POST /transfer handler.'), css: cyberCss, js: csrfSolution },
        explanation: 'The cookie proves who the browser belongs to, but not that the user meant to send this request. The token and the Origin check prove intent, and refusing GET keeps links and images from changing anything. Frameworks call this "CSRF middleware"; now you know what it checks.',
      }),
    ],
  },

  // ───────────────────────── Identity Vault ─────────────────────────
  {
    missionId: 'cyber-identity-1',
    steps: [
      concept('Storing passwords', md(
        'Databases leak. When they do, stored passwords must reveal **nothing usable**:',
        '- **Never plain text**, and never reversible encryption.',
        '- **Hash** with a slow, purpose-built function: Argon2id, scrypt, bcrypt or PBKDF2. Fast hashes like plain SHA-256 can be guessed billions of times a second.',
        '- Add a random **salt** per password, so identical passwords get different hashes and precomputed tables are useless.',
        '- Store the algorithm, cost, salt and hash together, e.g. `pbkdf2$100000$<salt>$<hash>`, so you can raise the cost later.',
        '',
        'This lab uses **PBKDF2-SHA256** from the browser\'s Web Crypto API, with 100,000 iterations so the checks run quickly. For production, OWASP currently recommends 600,000 iterations for PBKDF2-SHA256, or Argon2id.',
      ), { language: 'js', code: "const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])\nconst bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, key, 256)" }),
      code({
        title: 'Hash the vault',
        instructions: md(
          'Replace the plain-text storage:',
          '- `hashPassword(password)` returns a promise of `pbkdf2$<iterations>$<salt>$<hash>`: at least 100,000 iterations, a fresh 16-byte random salt as 32 hex characters, and a 32-byte PBKDF2-SHA256 hash as 64 hex characters.',
          '- `verifyPassword(password, stored)` returns a promise of `true` only if the password matches. Read the iterations and salt from `stored`, and compare hashes in constant time.',
        ),
        starter: { html: labPage('Authentication Guardian', 'This is the vault\'s password storage code.'), css: cyberCss, js: hashStarter },
        checks: [
          check.test('format', 'Stores pbkdf2$iterations$salt$hash', js`const stored = await hashPassword('hunter2')
const m = /^pbkdf2\$(\d+)\$([0-9a-f]{32})\$([0-9a-f]{64})$/.exec(stored)
expect(Boolean(m), 'the stored format (got ' + JSON.stringify(stored) + ')').toBe(true)
expect(Number(m[1]) >= 100000, 'at least 100,000 iterations').toBe(true)
expect(stored.includes('hunter2'), 'the password inside the stored value').toBe(false)`),
          check.test('salted', 'The same password hashes differently each time', js`const a = await hashPassword('hunter2')
const b = await hashPassword('hunter2')
expect(a === b, 'two hashes of the same password are identical').toBe(false)`),
          check.test('verify', 'verifyPassword accepts only the right password', js`const stored = await hashPassword('correct horse')
expect(await verifyPassword('correct horse', stored), 'the right password').toBe(true)
expect(await verifyPassword('correct horsf', stored), 'a wrong password').toBe(false)
expect(await verifyPassword('', stored), 'an empty password').toBe(false)`),
          check.test('real-hash', 'Produces genuine PBKDF2-SHA256 hashes', js`const stored = await hashPassword('neon')
const [, iterations, saltHex, hashHex] = stored.split('$')
const salt = new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16)))
const material = await crypto.subtle.importKey('raw', new TextEncoder().encode('neon'), 'PBKDF2', false, ['deriveBits'])
const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: Number(iterations), hash: 'SHA-256' }, material, 256))
const expected = Array.from(bits, (b) => b.toString(16).padStart(2, '0')).join('')
expect(hashHex, 'the hash part').toBe(expected)`),
        ],
        hints: [
          'Hashing needs three ingredients: the password, a random salt, and a slow function (PBKDF2). Verifying repeats the hash with the salt and iterations you stored, then compares.',
          'crypto.getRandomValues(new Uint8Array(16)) makes the salt. Import the password with crypto.subtle.importKey(\'raw\', …, \'PBKDF2\', false, [\'deriveBits\']), then deriveBits with { name: \'PBKDF2\', salt, iterations, hash: \'SHA-256\' } and 256 bits. Convert bytes to hex for storage.',
          "async function hashPassword(password) {\n  const salt = crypto.getRandomValues(new Uint8Array(16))\n  const hash = await derive(password, salt, ITERATIONS)\n  return 'pbkdf2$' + ITERATIONS + '$' + toHex(salt) + '$' + toHex(hash)\n}",
        ],
        solution: { html: labPage('Authentication Guardian', 'This is the vault\'s password storage code.'), css: cyberCss, js: hashSolution },
        explanation: 'A slow, salted hash means a stolen database costs an attacker real time per guess, per user. Storing the parameters with the hash lets you raise the cost later: re-hash each user\'s password the next time they log in.',
      }),
      concept('Login without leaks', md(
        'A login form can leak information even when passwords are hashed:',
        '- "No account called nyx" vs "Wrong password" tells an attacker which usernames exist (**user enumeration**). Use **one message** for both.',
        '- Unlimited attempts let bots try thousands of passwords. **Lock or slow down** an account after a few failures (and tell the real user how to recover).',
        '- A successful login resets the failure count.',
      )),
      code({
        title: 'Guard the gate',
        instructions: md(
          'The hashing from the last step is ready. Rewrite `createAuth()`:',
          '- `register(username, password)` stores only `await hashPassword(password)` in `users`.',
          '- `login(username, password)` returns `{ ok: true }` for a correct password, and otherwise `{ ok: false, error: \'Invalid username or password.\' }`, the **same** for unknown users and wrong passwords.',
          '- After **5** failed attempts for a username, every further login returns `{ ok: false, error: \'Too many attempts. Try again later.\' }`, even with the right password.',
          '- A successful login (before the lock) resets that username\'s failure count.',
        ),
        starter: { html: labPage('Authentication Guardian', 'createAuth() is the vault\'s login service.'), css: cyberCss, js: authStarter },
        checks: [
          check.test('stores-hash', 'Only hashes are stored', js`const auth = createAuth()
await auth.register('nyx', 'shadow-run')
const stored = auth.users.get('nyx')
expect(String(stored), 'stored value').toMatch(/^pbkdf2\$/)
expect(String(stored).includes('shadow-run'), 'the password inside the stored value').toBe(false)`),
          check.test('login', 'Correct passwords log in', js`const auth = createAuth()
await auth.register('nyx', 'shadow-run')
expect(await auth.login('nyx', 'shadow-run'), 'login with the right password').toEqual({ ok: true })`),
          check.test('same-error', 'Unknown users and wrong passwords look the same', js`const auth = createAuth()
await auth.register('nyx', 'shadow-run')
const wrong = await auth.login('nyx', 'nope')
const unknown = await auth.login('ghost', 'nope')
expect(wrong, 'wrong password').toEqual({ ok: false, error: 'Invalid username or password.' })
expect(unknown, 'unknown user').toEqual(wrong)`),
          check.test('lockout', 'Five failures lock the account', js`const auth = createAuth()
await auth.register('rio', 'pixel-pier')
for (let i = 0; i < 5; i++) await auth.login('rio', 'guess' + i)
expect(await auth.login('rio', 'pixel-pier'), 'the right password after 5 failures').toEqual({ ok: false, error: 'Too many attempts. Try again later.' })`),
          check.test('reset', 'A successful login resets the count', js`const auth = createAuth()
await auth.register('ada', 'lovelace-42')
for (let i = 0; i < 4; i++) await auth.login('ada', 'guess' + i)
expect((await auth.login('ada', 'lovelace-42')).ok, 'login after 4 failures').toBe(true)
for (let i = 0; i < 4; i++) await auth.login('ada', 'again' + i)
expect((await auth.login('ada', 'lovelace-42')).ok, 'login after 4 more failures').toBe(true)`),
        ],
        hints: [
          'Keep a second Map of failure counts per username. Check it before anything else in login.',
          'In register, await hashPassword before storing. In login, use verifyPassword(password, stored) only when a stored hash exists; treat a missing user as a failure with the same message.',
          "if ((failures.get(username) || 0) >= 5) return { ok: false, error: 'Too many attempts. Try again later.' }\nconst stored = users.get(username)\nconst ok = stored ? await verifyPassword(password, stored) : false",
        ],
        solution: { html: labPage('Authentication Guardian', 'createAuth() is the vault\'s login service.'), css: cyberCss, js: authSolution },
        explanation: 'Same message, same outcome, limited attempts: attackers learn nothing from failures and can\'t brute-force. Real systems lock for a time window rather than forever, rate-limit by IP as well, and add multi-factor authentication on top.',
      }),
    ],
  },
  {
    missionId: 'cyber-identity-2',
    steps: [
      concept('Broken access control', md(
        '**Authentication** answers "who are you?". **Authorization** answers "are you allowed to do this?", and it must be checked on the **server**, for **every** request.',
        '',
        'The classic bug is an **IDOR** (insecure direct object reference): `/invoices/102` returns invoice 102 to anyone signed in, so changing the number reveals other people\'s data. Hiding a button in the UI doesn\'t help; attackers call the API directly.',
        '',
        'Rules that prevent it:',
        '- **Deny by default**: allow only what a rule explicitly permits.',
        '- Check **ownership** (`invoice.ownerId === user.id`) or **role** (`user.role === \'admin\'`) on the server.',
        '- For data the user can\'t see, answering **404** instead of 403 avoids confirming that it exists.',
        '- `401` means "sign in first", `403` means "signed in, but not allowed".',
      )),
      code({
        title: 'Lock the doors',
        instructions: md(
          'Fix the invoice API. `user` is the signed-in user (`USERS.nyx` etc.), or `null`:',
          '- Every function returns `401` when `user` is `null`.',
          '- `getInvoice(user, id)`: members get **their own** invoices; admins get any. Missing invoices **and** other people\'s invoices both return `404`.',
          '- `listInvoices(user)`: members see only their invoices; admins see all.',
          '- `deleteUser(user, targetId)`: admins only. Anyone else gets `403` and nothing is deleted.',
        ),
        starter: { html: labPage('Locked Doors', 'These functions stand in for the invoice API.'), css: cyberCss, js: doorsStarter },
        checks: [
          check.test('own', 'Members can read their own invoices', js`const r = getInvoice(USERS.nyx, 101)
expect(r.status, 'status').toBe(200)
expect(r.body && r.body.id, 'invoice id').toBe(101)`),
          check.test('idor', 'Members can\'t read other people\'s invoices', js`expect(getInvoice(USERS.rio, 101).status, "rio reading nyx's invoice").toBe(404)
expect(getInvoice(USERS.rio, 999).status, 'a missing invoice').toBe(404)
expect(getInvoice(USERS.rio, 101).body, 'body returned').toBeUndefined()`),
          check.test('admin', 'Admins can read any invoice', js`expect(getInvoice(USERS.ada, 102).status, 'admin reading invoice 102').toBe(200)
expect(listInvoices(USERS.ada).body.length, 'admin list').toBe(3)`),
          check.test('list', 'Lists show only your own invoices', js`expect(listInvoices(USERS.nyx).body.map((i) => i.id), "nyx's list").toEqual([101, 103])
expect(listInvoices(USERS.rio).body.map((i) => i.id), "rio's list").toEqual([102])`),
          check.test('anon', 'Signed-out requests get 401', js`expect(getInvoice(null, 101).status, 'getInvoice').toBe(401)
expect(listInvoices(null).status, 'listInvoices').toBe(401)
expect(deleteUser(null, 3).status, 'deleteUser').toBe(401)`),
          check.test('roles', 'Only admins can delete users', js`expect(deleteUser(USERS.nyx, 3).status, 'a member deleting a user').toBe(403)
expect(accounts.has(3), 'account 3 still exists').toBe(true)
expect(deleteUser(USERS.ada, 3).status, 'an admin deleting a user').toBe(200)
expect(accounts.has(3), 'account 3 after the admin deleted it').toBe(false)`),
        ],
        hints: [
          'Every function needs the same first line (no user → 401), then a rule about who may see or do what.',
          'A small helper canSee(user, invoice) that returns true for admins or the owner keeps getInvoice and listInvoices consistent. In deleteUser, check user.role === \'admin\' before deleting.',
          "const canSee = (user, invoice) => user.role === 'admin' || invoice.ownerId === user.id\n// getInvoice: if (!invoice || !canSee(user, invoice)) return { status: 404 }",
        ],
        solution: { html: labPage('Locked Doors', 'These functions stand in for the invoice API.'), css: cyberCss, js: doorsSolution },
        explanation: 'Broken access control is the most common serious web flaw because the bug is an absence: a missing check. Putting the rule in one helper and calling it from every endpoint (deny by default) keeps it from being forgotten. In Phase 7, DevQuest\'s own database enforces rules like this with row-level security.',
      }),
    ],
  },
]
