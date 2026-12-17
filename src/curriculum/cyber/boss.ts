import type { BossContent } from '../content'
import { check, md } from '../builders'
import { cyberCss, cyberPage, js } from './shared'

const bankHtml = cyberPage('NeonBank (training)', `  <header>
    <h1>NeonBank</h1>
    <p class="lab-note">Deliberately vulnerable training app. It runs only inside this isolated sandbox.</p>
  </header>
  <main>
    <form id="login">
      <label for="username">Username</label>
      <input id="username" name="username" autocomplete="off">
      <label for="password">Password</label>
      <input id="password" name="password" type="password">
      <button type="submit">Sign in</button>
    </form>
    <p id="status" role="status"></p>
    <section id="account" hidden>
      <p>Balance: <span id="balance"></span> credits</p>
      <form id="transfer">
        <label for="to">To account</label>
        <input id="to" name="to">
        <label for="amount">Amount</label>
        <input id="amount" name="amount" type="number" min="1">
        <button type="submit">Send</button>
      </form>
      <form id="board">
        <label for="message">Post to the staff board</label>
        <input id="message" name="message">
        <button type="submit">Post</button>
      </form>
      <ul id="messages"></ul>
    </section>
  </main>`)

const bankCss = `${cyberCss}
header h1 {
  margin-bottom: 4px;
}

#messages {
  padding-left: 20px;
}
`

const clientCode = js`
// ───────────────────────── browser ─────────────────────────
let current = null
const statusEl = document.querySelector('#status')

function showAccount() {
  document.querySelector('#account').hidden = false
  document.querySelector('#balance').textContent = String(serverMyAccount(current).balance)
}

document.querySelector('#login').addEventListener('submit', (event) => {
  event.preventDefault()
  const form = event.target
  const session = serverLogin(form.username.value, form.password.value)
  if (!session) {
    statusEl.textContent = 'Wrong username or password.'
    return
  }
  current = session // a real server would send sessionCookie(session) as a Set-Cookie header
  statusEl.textContent = 'Signed in as ' + session.username
  showAccount()
})

document.querySelector('#transfer').addEventListener('submit', (event) => {
  event.preventDefault()
  const form = event.target
  const res = serverTransfer(current, { origin: 'https://bank.neonhq.test', csrf: current.csrfToken, to: form.to.value, amount: Number(form.amount.value) })
  statusEl.textContent = res.status === 200 ? 'Transfer sent.' : 'Transfer refused (' + res.status + ').'
  showAccount()
})

document.querySelector('#board').addEventListener('submit', (event) => {
  event.preventDefault()
  serverPostMessage(current, event.target.message.value)
  document.querySelector('#messages').replaceChildren()
  messages.forEach(renderMessage)
  event.target.reset()
})
`

const serverCommon = js`// NeonBank: a deliberately vulnerable TRAINING app. Everything runs inside this isolated sandbox.
// The "server" half stands in for a real backend; the "browser" half is the page's UI.
// The lab database (db) holds the users table: ada, nyx and rio.

const accounts = [
  { id: 'A-100', ownerId: 1, balance: 5000 },
  { id: 'A-200', ownerId: 2, balance: 1200 },
  { id: 'A-300', ownerId: 3, balance: 300 },
]
const sessions = new Map()
const messages = []

function newToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
}

function serverMyAccount(session) {
  return accounts.find((a) => a.ownerId === session.userId)
}

function serverPostMessage(session, text) {
  if (!session) return { status: 401 }
  messages.push({ author: session.username, text: String(text) })
  return { status: 201 }
}
`

const starterJs = js`// Investigation report: add the id of every flaw you find and fix.
// Ids: 'sqli', 'xss', 'idor', 'csrf', 'cookie', 'secret'
const findings = []

` + serverCommon + js`
// ───────────────────────── server ─────────────────────────
const SUPPORT_KEY = 'sk_live_NB_9f2c1e7a3d'

function serverLogin(username, password) {
  const rows = db.query("SELECT id, username FROM users WHERE username = '" + username + "' AND password = '" + password + "'")
  if (!rows.length) return null
  const session = { id: newToken(), userId: rows[0].id, username: rows[0].username, csrfToken: newToken() }
  sessions.set(session.id, session)
  return session
}

function sessionCookie(session) {
  return 'nb_session=' + session.id + '; Path=/'
}

// Statements page: GET /accounts/:id
function serverGetAccount(session, accountId) {
  if (!session) return null
  return accounts.find((a) => a.id === accountId) || null
}

// POST /transfer
function serverTransfer(session, req) {
  if (!session) return { status: 401 }
  const from = serverMyAccount(session)
  const amount = Number(req.amount)
  if (!from || !(amount > 0) || amount > from.balance) return { status: 400 }
  from.balance -= amount
  return { status: 200 }
}

// Link to the support desk
function supportTicketUrl(topic) {
  return '/support/new?key=' + SUPPORT_KEY + '&topic=' + encodeURIComponent(topic)
}

function renderMessage(message) {
  const li = document.createElement('li')
  li.innerHTML = '<b>' + message.author + '</b> ' + message.text
  document.querySelector('#messages').append(li)
  return li
}
` + clientCode

const referenceJs = js`// Investigation report: add the id of every flaw you find and fix.
// Ids: 'sqli', 'xss', 'idor', 'csrf', 'cookie', 'secret'
const findings = ['sqli', 'xss', 'idor', 'csrf', 'cookie', 'secret']

` + serverCommon + js`
// ───────────────────────── server ─────────────────────────
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

function serverLogin(username, password) {
  const rows = db.query('SELECT id, username FROM users WHERE username = ? AND password = ?', [username, password])
  if (!rows.length) return null
  const session = { id: newToken(), userId: rows[0].id, username: rows[0].username, csrfToken: newToken() }
  sessions.set(session.id, session)
  return session
}

function sessionCookie(session) {
  return 'nb_session=' + session.id + '; Path=/; Max-Age=3600; HttpOnly; Secure; SameSite=Lax'
}

// Statements page: GET /accounts/:id
function serverGetAccount(session, accountId) {
  if (!session) return null
  const account = accounts.find((a) => a.id === accountId)
  return account && account.ownerId === session.userId ? account : null
}

// POST /transfer
function serverTransfer(session, req) {
  if (!session) return { status: 401 }
  if (req.origin !== 'https://bank.neonhq.test' || !safeEqual(req.csrf, session.csrfToken)) return { status: 403 }
  const from = serverMyAccount(session)
  const amount = Number(req.amount)
  if (!from || !(amount > 0) || amount > from.balance) return { status: 400 }
  from.balance -= amount
  return { status: 200 }
}

// Link to the support desk. The server adds its own key when it forwards the ticket.
function supportTicketUrl(topic) {
  return '/support/new?topic=' + encodeURIComponent(topic)
}

function renderMessage(message) {
  const li = document.createElement('li')
  const author = document.createElement('b')
  author.textContent = message.author
  li.append(author, ' ' + message.text)
  document.querySelector('#messages').append(li)
  return li
}
` + clientCode

/** Breach Phantom: investigate a deliberately vulnerable training bank, report every flaw, and patch it. */
export const CYBER_BOSS: BossContent = {
  worldId: 'cyber',
  briefing: md(
    'The **Breach Phantom** is hiding inside **NeonBank**, a deliberately vulnerable training app. It works, which is exactly the problem: six planted flaws let the Phantom steal money, sessions and secrets.',
    '',
    'Everything runs in this isolated sandbox: the "server" functions and the lab database (`db`, with the users `ada`, `nyx` and `rio`) are simulated right next to the page. Investigate, then patch:',
    '- **sqli**: logging in must not be bypassable with crafted usernames or passwords.',
    '- **xss**: board messages must never run as HTML.',
    '- **idor**: `serverGetAccount` must only return the signed-in user\'s own account (otherwise `null`).',
    '- **csrf**: `serverTransfer` must refuse (`403`) requests without the session\'s CSRF token or from another origin.',
    '- **cookie**: the session cookie needs `HttpOnly`, `Secure` and `SameSite` (`Lax` or `Strict`).',
    '- **secret**: no live secret key may ship in the browser code, not even inside a URL.',
    '',
    'Report each flaw you fix by adding its id to `findings`. The bank must keep working: signing in, seeing your balance, sending money and posting messages.',
  ),
  starter: { html: bankHtml, css: bankCss, js: starterJs },
  checks: [
    check.test('sqli', 'Injection can\'t bypass the login', js`expect(serverLogin("ada' --", 'x'), "username ada' --").toBeNull()
expect(serverLogin("' OR '1'='1' --", 'x'), "username ' OR '1'='1' --").toBeNull()
expect(serverLogin('ada', "' OR '1'='1"), "password ' OR '1'='1").toBeNull()
const s = serverLogin('nyx', 'shadow-run')
expect(s && s.username, 'nyx with the right password').toBe('nyx')`),
    check.test('xss', 'Board messages render as text', js`const li = renderMessage({ author: '<i>mallory</i>', text: '<img src=x onerror="window.__pwned = 1">' })
await wait(50)
expect(li.querySelector('img, i'), 'an element created from the message').toBeNull()
expect(li.textContent, 'the message text').toContain('<img src=x')
expect(window.__pwned, 'window.__pwned').toBeUndefined()`),
    check.test('idor', 'Accounts are private to their owners', js`const s = serverLogin('nyx', 'shadow-run')
expect(serverGetAccount(s, 'A-100'), "nyx reading ada's account").toBeNull()
const own = serverGetAccount(s, 'A-200')
expect(own && own.balance, "nyx's own balance").toBe(1200)`),
    check.test('csrf', 'Transfers need the CSRF token', js`const s = serverLogin('rio', 'pixel-pier')
const before = serverMyAccount(s).balance
expect(serverTransfer(s, { origin: 'https://evil.test', to: 'A-100', amount: 50 }).status, 'a forged transfer from evil.test').toBe(403)
expect(serverTransfer(s, { origin: 'https://bank.neonhq.test', csrf: 'guess', to: 'A-100', amount: 50 }).status, 'a wrong token').toBe(403)
expect(serverMyAccount(s).balance, 'balance after forged transfers').toBe(before)
expect(serverTransfer(s, { origin: 'https://bank.neonhq.test', csrf: s.csrfToken, to: 'A-100', amount: 10 }).status, 'a genuine transfer').toBe(200)`),
    check.test('cookie', 'The session cookie is armoured', js`const s = serverLogin('ada', 'lovelace-42')
const parts = sessionCookie(s).split(';').map((p) => p.trim().toLowerCase())
expect(parts[0], 'name=value').toBe('nb_session=' + s.id.toLowerCase())
expect(parts.includes('httponly'), 'HttpOnly').toBe(true)
expect(parts.includes('secure'), 'Secure').toBe(true)
expect(parts.some((p) => p === 'samesite=lax' || p === 'samesite=strict'), 'SameSite=Lax or Strict').toBe(true)`),
    check.source('secret', 'No live secret key in the browser code', 'js', 'sk_live_', { negate: true }),
    check.test('secret-url', 'Support links carry no key', js`const url = supportTicketUrl('locked out')
expect(/key=/i.test(url), 'a key in ' + url).toBe(false)
expect(url, 'the support link').toContain('topic=locked%20out')`),
    check.test('report', 'Every flaw is reported', js`expect([...findings].sort(), 'findings').toEqual(['cookie', 'csrf', 'idor', 'secret', 'sqli', 'xss'])`),
    check.test('works', 'The bank still works end to end', js`input($('#username'), 'nyx')
input($('#password'), 'shadow-run')
submit($('#login'))
expect($('#status').textContent, '#status after signing in').toBe('Signed in as nyx')
expect($('#account').hidden, '#account hidden').toBe(false)
expect($('#balance').textContent, '#balance').toBe(String(serverMyAccount(current).balance))
const before = serverMyAccount(current).balance
input($('#to'), 'A-300')
input($('#amount'), '25')
submit($('#transfer'))
expect($('#status').textContent, '#status after a transfer').toBe('Transfer sent.')
expect($('#balance').textContent, '#balance after sending 25').toBe(String(before - 25))
input($('#message'), 'Shift handover at <b>22:00</b>')
submit($('#board'))
const last = $$('#messages li').at(-1)
expect(last && last.textContent, 'the posted message').toBe('nyx Shift handover at <b>22:00</b>')`),
  ],
  hints: [
    'Investigate one flaw at a time: try the attack in the console, watch it succeed, fix it, and watch it fail. Each flaw matches a mission in this world.',
    'Ask of every server function: who is calling, what are they allowed to do, and is any of their input treated as code (SQL or HTML) instead of data? Then check what the browser can see that it shouldn\'t.',
    'Placeholders (?) for SQL, textContent for HTML, an ownership check for accounts, a token check for transfers, cookie attributes for the session, and the server (not the browser) for the support key.',
  ],
  referenceSolution: { html: bankHtml, css: bankCss, js: referenceJs },
}
