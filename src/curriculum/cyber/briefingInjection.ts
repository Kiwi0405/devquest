import type { MissionContent } from '../content'
import { check, code, concept, md, q, quiz } from '../builders'
import { cyberCss, cyberPage, js, labPage } from './shared'

// ───────────────────────── shared lab code ─────────────────────────

const triageLog = js`// A slice of tonight's request log
const LOG = [
  { id: 1, ip: '10.0.0.5', type: 'request', query: 'q=neon visor' },
  { id: 2, ip: '10.0.0.9', type: 'request', query: "user=admin' OR '1'='1" },
  { id: 3, ip: '10.0.0.7', type: 'request', query: 'q=<script>alert(1)</script>' },
  { id: 4, ip: '10.0.0.8', type: 'login-failed' },
  { id: 5, ip: '10.0.0.8', type: 'login-failed' },
  { id: 6, ip: '10.0.0.8', type: 'login-failed' },
  { id: 7, ip: '10.0.0.8', type: 'login-failed' },
  { id: 8, ip: '10.0.0.8', type: 'login-failed' },
]
`

const boardHtml = cyberPage('XSS Hunter', `  <main>
    <h1>Operations message board</h1>
    <p class="lab-note">Isolated training lab: scripts that run here can't reach anything outside this sandbox.</p>
    <form id="post-form">
      <label for="author">Name</label>
      <input id="author" name="author" required>
      <label for="message">Message</label>
      <textarea id="message" name="message" rows="3" required></textarea>
      <label for="link">Website (optional)</label>
      <input id="link" name="link">
      <button type="submit">Post</button>
    </form>
    <ul id="posts"></ul>
  </main>`)

const boardStarter = js`const form = document.querySelector('#post-form')
const list = document.querySelector('#posts')

function renderPost(post) {
  const li = document.createElement('li')
  li.innerHTML = '<strong>' + post.author + '</strong>: ' + post.message +
    (post.link ? ' <a href="' + post.link + '">website</a>' : '')
  list.append(li)
  return li
}

form.addEventListener('submit', (event) => {
  event.preventDefault()
  renderPost({ author: form.author.value, message: form.message.value, link: form.link.value })
  form.reset()
})

renderPost({ author: 'Nyx', message: 'Shift starts at 22:00. Stay sharp!', link: 'https://neonhq.test' })
`

const boardSolution = js`const form = document.querySelector('#post-form')
const list = document.querySelector('#posts')

// Only real web links: javascript:, data: and anything unparseable are refused.
function safeUrl(value) {
  try {
    const url = new URL(String(value).trim())
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
}

function renderPost(post) {
  const li = document.createElement('li')
  const author = document.createElement('strong')
  author.textContent = post.author
  li.append(author, ': ' + post.message)
  const href = post.link ? safeUrl(post.link) : null
  if (href) {
    const a = document.createElement('a')
    a.href = href
    a.textContent = 'website'
    a.rel = 'noopener noreferrer'
    li.append(' ', a)
  }
  list.append(li)
  return li
}

form.addEventListener('submit', (event) => {
  event.preventDefault()
  renderPost({ author: form.author.value, message: form.message.value, link: form.link.value })
  form.reset()
})

renderPost({ author: 'Nyx', message: 'Shift starts at 22:00. Stay sharp!', link: 'https://neonhq.test' })
`

const sqlHtml = cyberPage('SQL Injection Investigator', `  <main>
    <h1>NeonHQ staff portal</h1>
    <p class="lab-note">Isolated training lab. <code>db</code> is an offline practice database with a <code>users</code> and a <code>products</code> table.</p>
    <form id="login">
      <label for="username">Username</label>
      <input id="username" name="username" autocomplete="off">
      <label for="password">Password</label>
      <input id="password" name="password" type="password">
      <button type="submit">Sign in</button>
    </form>
    <p id="result" role="status"></p>
    <form id="search">
      <label for="q">Search the shop</label>
      <input id="q" name="q" type="search">
      <button type="submit">Search</button>
    </form>
    <ul id="products"></ul>
  </main>`)

const sqlUi = js`
const loginForm = document.querySelector('#login')
const result = document.querySelector('#result')
const searchForm = document.querySelector('#search')
const productList = document.querySelector('#products')

loginForm.addEventListener('submit', (event) => {
  event.preventDefault()
  try {
    const user = login(loginForm.username.value, loginForm.password.value)
    result.textContent = user ? 'Welcome, ' + user.username + '!' : 'Wrong username or password.'
  } catch (error) {
    result.textContent = ERROR_TEXT(error)
  }
})

searchForm.addEventListener('submit', (event) => {
  event.preventDefault()
  productList.replaceChildren()
  try {
    for (const product of searchProducts(searchForm.q.value)) {
      const li = document.createElement('li')
      li.textContent = product.name + ' (' + product.price + ' credits)'
      productList.append(li)
    }
  } catch (error) {
    result.textContent = ERROR_TEXT(error)
  }
})
`

const sqlStarter = js`// db.query(sql, params) runs SQL against the lab database and returns an array of rows.

function login(username, password) {
  const rows = db.query("SELECT id, username, role FROM users WHERE username = '" + username + "' AND password = '" + password + "'")
  return rows[0] || null
}

function searchProducts(term) {
  return db.query("SELECT id, name, price FROM products WHERE hidden = 0 AND name LIKE '%" + term + "%' ORDER BY price")
}
` + sqlUi.replace(/ERROR_TEXT\(error\)/g, 'error.message')

const sqlSolution = js`// db.query(sql, params) runs SQL against the lab database and returns an array of rows.
// Every value travels as a ? parameter, so it is always data and never part of the query.

function login(username, password) {
  const rows = db.query('SELECT id, username, role FROM users WHERE username = ? AND password = ?', [username, password])
  return rows[0] || null
}

function searchProducts(term) {
  return db.query('SELECT id, name, price FROM products WHERE hidden = 0 AND name LIKE ? ORDER BY price', ['%' + term + '%'])
}
` + sqlUi.replace(/ERROR_TEXT\(error\)/g, "'Something went wrong. Try again.'")

const gateStarter = js`// POST /signup sends its JSON body here. The browser form has "required" fields,
// but attackers don't use your form: they send whatever they like.

function validateSignup(body) {
  // TODO: this trusts everything it is given
  return { ok: true, value: body }
}

console.log(validateSignup({ username: 'nyx', email: 'nyx@neonhq.test', age: 19, role: 'admin' }))
`

const gateSolution = js`// POST /signup sends its JSON body here. The browser form has "required" fields,
// but attackers don't use your form: they send whatever they like.

const USERNAME = /^[A-Za-z0-9_]{3,20}$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateSignup(body) {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { ok: false, errors: { body: 'Send a JSON object.' } }
  }
  const errors = {}
  const username = typeof body.username === 'string' ? body.username.trim() : ''
  if (!USERNAME.test(username)) errors.username = 'Use 3 to 20 letters, digits or underscores.'

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (email.length > 254 || !EMAIL.test(email)) errors.email = 'Enter a valid email address.'

  const age = body.age
  if (typeof age !== 'number' || !Number.isInteger(age) || age < 13 || age > 120) errors.age = 'Age must be a whole number from 13 to 120.'

  if (Object.keys(errors).length) return { ok: false, errors }
  // Build the value from the allowlist only: role, isAdmin and friends never get through.
  return { ok: true, value: { username, email, age } }
}

console.log(validateSignup({ username: 'nyx', email: 'nyx@neonhq.test', age: 19, role: 'admin' }))
`

/** Cyber Defense HQ, chapters 1–2: Threat Briefing and Injection Lab. */
export const CYBER_BRIEFING_INJECTION: MissionContent[] = [
  // ───────────────────────── Threat Briefing ─────────────────────────
  {
    missionId: 'cyber-briefing-1',
    steps: [
      concept('The defender\'s map', md(
        'Security protects three things, the **CIA triad**:',
        '- **Confidentiality**: only the right people can read data (a leaked password table breaks it).',
        '- **Integrity**: data can\'t be changed without permission (a forged bank transfer breaks it).',
        '- **Availability**: the service keeps working (a flood of requests that takes the site down breaks it).',
        '',
        'An app\'s **attack surface** is every place untrusted input gets in: form fields, URLs, headers, cookies, uploaded files, third-party packages. Everything from outside is untrusted until your **server** checks it, because attackers skip your page and send requests directly.',
        '',
        'The **OWASP Top 10** lists the most common serious web risks. The 2021 edition, which you will meet throughout this world:',
        '1. Broken access control · 2. Cryptographic failures · 3. Injection (including XSS) · 4. Insecure design · 5. Security misconfiguration',
        '6. Vulnerable and outdated components · 7. Identification and authentication failures · 8. Software and data integrity failures · 9. Security logging and monitoring failures · 10. Server-side request forgery',
        '',
        '**Rules of engagement**: only test systems you own or have written permission to test. Every DevQuest lab is an isolated sandbox built to be attacked.',
      )),
      quiz('Threat board', [
        q('b1-q1', 'An attacker changes the amount on someone else\'s transfer. Which part of the CIA triad is broken?', ['Confidentiality', 'Integrity', 'Availability', 'None, it is a usability bug'], 1,
          'Integrity means data can\'t be changed without permission. A tampered transfer is the textbook case.'),
        q('b1-q2', 'Your form has maxlength="20" on the username. Is the server safe from 10,000-character usernames?', ['Yes, the browser enforces it', 'No: attackers can send requests without using your form', 'Yes, if the input is also required', 'Only on mobile'], 1,
          'Browser checks are for the user\'s convenience. Anyone can send a raw HTTP request, so the server must validate everything again.'),
        q('b1-q3', 'Which of these is part of a web app\'s attack surface?', ['Only the login form', 'Only the database', 'Every input: forms, URLs, headers, cookies, files and dependencies', 'Only pages behind a login'], 2,
          'Anything that carries data from outside into your system can carry an attack.'),
        q('b1-q4', 'Which OWASP Top 10 risk ranked first in the 2021 edition?', ['Injection', 'Broken access control', 'Cross-site request forgery', 'Weak passwords'], 1,
          'Broken access control, such as reading another user\'s data by changing an id, was the most common serious risk found.'),
        q('b1-q5', 'You spot a flaw in a company\'s live website while browsing. What should you do?', ['Exploit it to prove it is real', 'Report it through their security contact or disclosure policy, without exploiting it', 'Post it publicly so they fix it fast', 'Ignore it'], 1,
          'Responsible disclosure: report privately (look for security.txt or a bug bounty page) and never test without permission.'),
      ]),
    ],
  },
  {
    missionId: 'cyber-briefing-2',
    steps: [
      concept('Reading the signs', md(
        'Defenders find attacks in **logs**. A few patterns show up again and again:',
        '- **SQL injection probes**: quotes and logic in a parameter, like `\' OR \'1\'=\'1` or `UNION SELECT`.',
        '- **XSS probes**: HTML or script in a parameter, like `<script>`, `onerror=` or `javascript:`.',
        '- **Brute force**: many failed logins from one address in a short time.',
        '',
        'Triage means sorting incidents by **severity** so the worst get attention first: `critical` (data can be stolen or changed now), `high`, `medium`, `low`.',
        '',
        'Detection rules are code like any other: write them as **pure functions** (input in, result out, no side effects) so they are easy to test.',
      ), { language: 'js', code: "const looksLikeSqli = (text) => /'\\s*or\\s*'?1'?\\s*=\\s*'?1|union\\s+select/i.test(text)\nlooksLikeSqli(\"user=admin' OR '1'='1\") // true" }),
      code({
        title: 'Incident triage',
        instructions: md(
          'Write `triage(events)`. Each event has `id`, `ip`, `type` (`request` or `login-failed`) and, for requests, a `query` string. Return an array of incidents `{ type, severity, ip }`:',
          '- `sqli`, severity `critical`: a request whose query contains `\' OR \'1\'=\'1` (any spacing or case, quotes around the 1s optional), `UNION SELECT`, or `--`.',
          '- `xss`, severity `high`: a request whose query contains `<script`, `onerror=` or `javascript:` (any case).',
          '- `brute-force`, severity `high`: **one** incident per IP with **5 or more** `login-failed` events.',
          '',
          'Sort critical incidents first, then high, keeping log order within the same severity (brute-force incidents come after request incidents of the same severity). Don\'t change the `events` array.',
        ),
        starter: { html: labPage('Incident Triage', 'The request log is in LOG.'), css: cyberCss, js: triageLog + js`
function triage(events) {
  const incidents = []
  // TODO: detect sqli, xss and brute-force
  return incidents
}

console.table(triage(LOG))
` },
        checks: [
          check.test('sqli', 'Flags SQL injection as critical', js`expect(triage([{ id: 1, ip: '10.0.0.9', type: 'request', query: "user=admin' OR '1'='1" }]), 'quote-OR probe').toEqual([{ type: 'sqli', severity: 'critical', ip: '10.0.0.9' }])
expect(triage([{ id: 2, ip: '10.0.0.3', type: 'request', query: 'id=1 union select password from users' }]).map((i) => i.type), 'UNION SELECT').toEqual(['sqli'])
expect(triage([{ id: 3, ip: '10.0.0.3', type: 'request', query: "name=ada'--" }]).map((i) => i.type), 'comment').toEqual(['sqli'])`),
          check.test('xss', 'Flags XSS probes as high, in any letter case', js`expect(triage([{ id: 1, ip: '10.0.0.7', type: 'request', query: 'q=<ScRiPt>alert(1)</script>' }]), 'script tag').toEqual([{ type: 'xss', severity: 'high', ip: '10.0.0.7' }])
expect(triage([{ id: 2, ip: '10.0.0.7', type: 'request', query: 'img=<img src=x OnError=alert(1)>' }]).length, 'onerror').toBe(1)
expect(triage([{ id: 3, ip: '10.0.0.7', type: 'request', query: 'next=JavaScript:alert(1)' }]).length, 'javascript: URL').toBe(1)`),
          check.test('benign', 'Ignores normal traffic', js`expect(triage([{ id: 1, ip: '10.0.0.5', type: 'request', query: 'q=neon visor' }, { id: 2, ip: '10.0.0.5', type: 'request', query: "q=o'brien" }]), 'normal searches').toEqual([])`),
          check.test('brute', 'Raises one brute-force incident per IP at 5 failed logins', js`const fails = (ip, n) => Array.from({ length: n }, (_, i) => ({ id: i + 1, ip, type: 'login-failed' }))
expect(triage(fails('10.0.0.8', 4)), '4 failures').toEqual([])
expect(triage(fails('10.0.0.8', 7)), '7 failures').toEqual([{ type: 'brute-force', severity: 'high', ip: '10.0.0.8' }])
expect(triage([...fails('10.0.0.1', 3), ...fails('10.0.0.2', 3)]), '3 + 3 from different IPs').toEqual([])`),
          check.test('order', 'Lists critical incidents first', js`const out = triage(LOG)
expect(out.map((i) => i.type), 'incident order for LOG').toEqual(['sqli', 'xss', 'brute-force'])`),
          check.test('pure', 'Leaves the events array unchanged', js`const copy = JSON.parse(JSON.stringify(LOG))
triage(LOG)
expect(LOG, 'LOG after triage').toEqual(copy)`),
        ],
        hints: [
          'Handle request events and login failures separately: patterns for the first, a count per IP for the second. Then combine and sort.',
          'Regular expressions with the i flag ignore case: /<script|onerror\\s*=|javascript:/i. Count failures in a Map keyed by ip. A copy sorted by a rank lookup like { critical: 0, high: 1 } keeps equal items in order (sort is stable).',
          "const SQLI = /'\\s*or\\s*'?1'?\\s*=\\s*'?1|union\\s+select|--/i\nconst XSS = /<script|onerror\\s*=|javascript:/i\n// for each request: if (SQLI.test(e.query)) incidents.push({ type: 'sqli', severity: 'critical', ip: e.ip })\n// then: incidents.sort((a, b) => RANK[a.severity] - RANK[b.severity])",
        ],
        solution: { html: labPage('Incident Triage', 'The request log is in LOG.'), css: cyberCss, js: triageLog + js`
const SQLI = /'\s*or\s*'?1'?\s*=\s*'?1|union\s+select|--/i
const XSS = /<script|onerror\s*=|javascript:/i
const RANK = { critical: 0, high: 1, medium: 2, low: 3 }

function triage(events) {
  const incidents = []
  const failures = new Map()
  for (const event of events) {
    if (event.type === 'request') {
      const query = String(event.query || '')
      if (SQLI.test(query)) incidents.push({ type: 'sqli', severity: 'critical', ip: event.ip })
      else if (XSS.test(query)) incidents.push({ type: 'xss', severity: 'high', ip: event.ip })
    } else if (event.type === 'login-failed') {
      failures.set(event.ip, (failures.get(event.ip) || 0) + 1)
    }
  }
  for (const [ip, count] of failures) {
    if (count >= 5) incidents.push({ type: 'brute-force', severity: 'high', ip })
  }
  return incidents.sort((a, b) => RANK[a.severity] - RANK[b.severity])
}

console.table(triage(LOG))
` },
        explanation: 'Signature rules like these catch noisy, automated probes. Real tools add rate windows, allowlists and context, but the shape is the same: pure detection functions, ranked output, and a human who looks at the critical items first.',
      }),
    ],
  },

  // ───────────────────────── Injection Lab ─────────────────────────
  {
    missionId: 'cyber-injection-1',
    steps: [
      concept('Cross-site scripting (XSS)', md(
        'XSS happens when a page treats **untrusted text as HTML**. The attacker\'s "message" becomes markup, and its script runs with the victim\'s session: it can read the page, act as the user, or redirect them.',
        '- **Stored XSS**: the payload is saved (a comment) and runs for everyone who views it.',
        '- **Reflected / DOM XSS**: the payload comes from the URL or an input and is written straight into the page.',
        '',
        'The dangerous sinks are `innerHTML`, `outerHTML`, `insertAdjacentHTML` and `document.write`. `<script>` tags inserted with innerHTML don\'t run, but `<img src=x onerror=…>` does.',
        '',
        '**The fix**: build elements and set `textContent`, which is always plain text. Links need one more guard: `href="javascript:…"` runs code when clicked, so only allow `http:` and `https:` URLs. A Content Security Policy is a valuable second layer, but never the only one.',
      ), { language: 'js', code: "// ❌ runs the attacker's HTML\nli.innerHTML = '<b>' + name + '</b>'\n\n// ✅ always plain text\nconst b = document.createElement('b')\nb.textContent = name\nli.append(b)" }),
      quiz('Spot the sink', [
        q('x1-q1', 'Which line is safe for a message typed by a visitor?', ['el.innerHTML = msg', 'el.insertAdjacentHTML(\'beforeend\', msg)', 'el.textContent = msg', 'document.write(msg)'], 2,
          'textContent never parses HTML. The other three turn the text into markup.'),
        q('x1-q2', 'Why is checking for "<script" not enough to stop XSS?', ['It is enough', 'Event handlers like onerror and javascript: URLs run code without a script tag', 'Scripts are blocked by browsers anyway', 'Because of HTTPS'], 1,
          'Blocklists always miss something. Encode output (textContent) instead of trying to spot every bad input.'),
      ]),
      code({
        title: 'Hunt the XSS',
        instructions: md(
          'The message board renders posts with `innerHTML`, so a message like `<img src=x onerror=…>` runs code. Fix it:',
          '- `renderPost(post)` must show the author and message as **plain text**: an `li` with a `strong` holding the author, then `: ` and the message. Don\'t use `innerHTML` anywhere.',
          '- Write `safeUrl(value)` that returns the normalised URL (`new URL(value).href`) for `http:` and `https:` links and `null` for anything else, including `javascript:` URLs and text that isn\'t a URL.',
          '- Only add the **website** link when `safeUrl` accepts it.',
        ),
        starter: { html: boardHtml, css: cyberCss, js: boardStarter },
        checks: [
          check.test('plain-text', 'Messages render as text, not HTML', js`const li = renderPost({ author: '<b>Mallory</b>', message: '<img src=x onerror="window.__pwned = 1">', link: '' })
await wait(50)
expect(li.querySelector('img, b'), 'an element created from the message').toBeNull()
expect(li.textContent, 'the visible text').toContain('<img src=x')
expect(window.__pwned, 'window.__pwned (set by the payload)').toBeUndefined()`),
          check.test('form', 'Posts from the form are safe too', js`input($('#author'), 'Rio')
input($('#message'), '<script>window.__pwned = 2</script>Hello')
submit($('#post-form'))
const last = $$('#posts li').at(-1)
expect(last.textContent, 'the new post').toContain('<script>')
expect(last.querySelector('script'), 'a script element in the post').toBeNull()`),
          check.test('safe-url', 'safeUrl allows only http and https', js`expect(safeUrl('https://neonhq.test'), 'https').toBe('https://neonhq.test/')
expect(safeUrl('http://neonhq.test/a?b=1'), 'http').toBe('http://neonhq.test/a?b=1')
expect(safeUrl('javascript:alert(1)'), 'javascript:').toBeNull()
expect(safeUrl('  JavaScript:alert(1)'), 'spaced, mixed-case javascript:').toBeNull()
expect(safeUrl('data:text/html,<script>alert(1)</script>'), 'data:').toBeNull()
expect(safeUrl('not a url'), 'plain text').toBeNull()`),
          check.test('links', 'Only safe website links are rendered', js`const bad = renderPost({ author: 'M', message: 'click me', link: 'javascript:alert(document.cookie)' })
expect(bad.querySelector('a'), 'a link for javascript:').toBeNull()
const good = renderPost({ author: 'Nyx', message: 'hi', link: 'https://neonhq.test/nyx' })
const a = good.querySelector('a')
expect(a && a.getAttribute('href'), 'the website link').toBe('https://neonhq.test/nyx')
expect(a.textContent, 'link text').toBe('website')`),
          check.source('no-innerhtml', 'No innerHTML in script.js', 'js', 'innerHTML|insertAdjacentHTML|document\\.write', { negate: true }),
        ],
        hints: [
          'Anything assigned to innerHTML is parsed as markup. Build the li from elements and text nodes instead, and check link URLs before using them.',
          'document.createElement(\'strong\') plus textContent gives safe author text, and li.append(strong, \': \' + post.message) adds the message as a text node. In safeUrl, new URL(value.trim()) throws for non-URLs (catch it) and exposes .protocol.',
          "function safeUrl(value) {\n  try {\n    const url = new URL(String(value).trim())\n    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null\n  } catch {\n    return null\n  }\n}",
        ],
        solution: { html: boardHtml, css: cyberCss, js: boardSolution },
        explanation: 'Encoding output with textContent makes every message inert, whatever it contains, and an allowlist of URL schemes closes the javascript: link trick. Because the fix is on output, it also protects posts already stored with payloads in them.',
      }),
    ],
  },
  {
    missionId: 'cyber-injection-2',
    steps: [
      concept('SQL injection', md(
        'When a query is built by **joining strings**, input can change the query itself:',
        '',
        '`"... WHERE username = \'" + name + "\' AND password = \'" + pw + "\'"`',
        '',
        'With the username `ada\' --`, the query becomes `WHERE username = \'ada\' --\' AND password = \'…\'`. `--` starts a comment, so the password check disappears and the attacker is logged in as Ada. `\' OR \'1\'=\'1` makes the condition always true; `\'; DROP TABLE products; --` runs a second statement.',
        '',
        '**The fix is parameterised queries**: the SQL has `?` placeholders and the values are sent separately. The database treats them as data, always, whatever characters they contain. Escaping by hand and blocklists of "bad words" are fragile; placeholders are the real defence.',
        '',
        'Also: never show raw database errors to users. They reveal table names and query structure to an attacker.',
        '',
        'This lab has `db.query(sql, params)`, an offline training database that behaves like a real one for these attacks.',
      ), { language: 'js', code: "// ❌ injectable\ndb.query(\"SELECT * FROM users WHERE username = '\" + name + \"'\")\n\n// ✅ parameterised\ndb.query('SELECT * FROM users WHERE username = ?', [name])" }),
      code({
        title: 'Stop the injection',
        instructions: md(
          'Someone signed in as the admin without a password. Try it yourself first: type `ada\' --` as the username, with any password.',
          '',
          'Then fix it:',
          '- `login(username, password)` and `searchProducts(term)` must use `?` placeholders with a params array. No user input may be joined into the SQL text.',
          '- `searchProducts` still finds names **containing** the term (put the `%` wildcards in the parameter, not the SQL) and never returns hidden products.',
          '- When something goes wrong, `#result` says `Something went wrong. Try again.` instead of the database error.',
        ),
        starter: { html: sqlHtml, css: cyberCss, js: sqlStarter },
        checks: [
          check.test('login', 'Real users can still sign in', js`expect(login('nyx', 'shadow-run') && login('nyx', 'shadow-run').username, 'nyx with the right password').toBe('nyx')
expect(login('nyx', 'wrong'), 'nyx with a wrong password').toBeNull()`),
          check.test('bypass', 'Injection can\'t bypass the password', js`expect(login("ada' --", 'anything'), "username ada' --").toBeNull()
expect(login("' OR '1'='1' --", 'x'), "username ' OR '1'='1' --").toBeNull()
expect(login('ada', "' OR '1'='1"), "password ' OR '1'='1").toBeNull()`),
          check.test('quotes', 'Names with apostrophes don\'t break the query', js`expect(() => login("o'brien", 'x'), "login with o'brien").not.toThrow()
expect(() => searchProducts("o'clock"), "searching o'clock").not.toThrow()`),
          check.test('search', 'Search still works and hides internal products', js`expect(searchProducts('gl').map((p) => p.name), 'search for gl').toEqual(['Glow Ink', 'Pulse Gloves'])
const leaked = searchProducts("%' OR hidden = 1 --").some((p) => p.name === 'Prototype Key')
expect(leaked, 'the hidden Prototype Key leaked').toBe(false)
searchProducts("'; DROP TABLE products; --")
expect(db.tables(), 'tables after an injected DROP TABLE').toContain('products')`),
          check.test('params', 'Values travel as parameters', js`db.log.length = 0
login('rio', 'pixel-pier')
searchProducts('visor')
expect(db.log.length, 'queries run').toBe(2)
expect(db.log[0].sql.includes('rio') || db.log[0].sql.includes('pixel-pier'), 'login values inside the SQL text').toBe(false)
expect(db.log[1].sql.includes('visor'), 'search term inside the SQL text').toBe(false)`),
          check.test('errors', 'Database errors stay hidden', js`const original = db.query
db.query = () => { throw new Error('SqlError: no such table: users') }
try {
  input($('#username'), 'x')
  input($('#password'), 'y')
  submit($('#login'))
} finally {
  db.query = original
}
expect($('#result').textContent.trim(), '#result').toBe('Something went wrong. Try again.')`),
        ],
        hints: [
          'The query text must be fixed. Everything that comes from the user goes in the second argument of db.query, in the same order as the ? marks.',
          "For LIKE, keep the SQL as name LIKE ? and pass '%' + term + '%' as the value. In the catch blocks, show a fixed message instead of error.message.",
          "db.query('SELECT id, username, role FROM users WHERE username = ? AND password = ?', [username, password])",
        ],
        solution: { html: sqlHtml, css: cyberCss, js: sqlSolution },
        explanation: 'Placeholders separate code from data: the database parses the query first, then fills in values that can never become SQL. That one habit closes the whole class of attacks you just tried, and generic error messages stop the database from helping attackers along the way. (This lab compares plain-text passwords to keep the focus on injection. The Identity Vault fixes that.)',
      }),
    ],
  },
  {
    missionId: 'cyber-injection-3',
    steps: [
      concept('Validate on the server, with an allowlist', md(
        '**Client-side validation** (`required`, `pattern`, `type="email"`) helps honest users. It does nothing against an attacker, who sends requests directly. The server must check **every** field again.',
        '',
        'Good server validation:',
        '- **Allowlists**: say what *is* allowed (`/^[A-Za-z0-9_]{3,20}$/`) instead of trying to list what is bad.',
        '- Checks **types** (`typeof age === \'number\'`), **ranges** and **lengths**, and normalises values (trim, lowercase emails).',
        '- Reports **all** problems at once, so honest users can fix their form in one go.',
        '- Builds the stored object from the **allowed fields only**. Copying the whole body lets an attacker add `role: "admin"` or `isAdmin: true`. This is called **mass assignment**.',
        '',
        'Validation narrows input. It is not a replacement for output encoding or parameterised queries; you need all three.',
      ), { language: 'js', code: "// ❌ mass assignment: whatever the client sent is saved\nsaveUser({ ...body })\n\n// ✅ pick the allowed fields\nsaveUser({ username: body.username, email: body.email })" }),
      code({
        title: 'Build the gatekeeper',
        instructions: md(
          'Write `validateSignup(body)` for the sign-up endpoint. It returns `{ ok: true, value }` or `{ ok: false, errors }`, where `errors` maps each bad field to a message:',
          '- `body` must be a plain object (not `null`, an array or a string); otherwise `errors.body` explains.',
          '- `username`: a string that, after trimming, is 3–20 letters, digits or underscores.',
          '- `email`: a string that, after trimming and lowercasing, looks like `name@domain.tld` and is at most 254 characters.',
          '- `age`: a whole **number** from 13 to 120 (the string `"19"` is not a number).',
          '- Report every invalid field at once.',
          '- `value` holds **only** the trimmed `username`, the normalised `email` and `age`, nothing else from the body.',
        ),
        starter: { html: labPage('Input Gatekeeper', 'validateSignup() stands in for the POST /signup handler.'), css: cyberCss, js: gateStarter },
        checks: [
          check.test('valid', 'Accepts and normalises a valid sign-up', js`expect(validateSignup({ username: ' Nyx_07 ', email: ' NYX@NeonHQ.test ', age: 19 }), 'a valid body').toEqual({ ok: true, value: { username: 'Nyx_07', email: 'nyx@neonhq.test', age: 19 } })`),
          check.test('mass-assignment', 'Drops fields that aren\'t allowed', js`const r = validateSignup({ username: 'rio', email: 'rio@neonhq.test', age: 30, role: 'admin', isAdmin: true })
expect(r.ok, 'ok').toBe(true)
expect(Object.keys(r.value).sort(), 'fields in value').toEqual(['age', 'email', 'username'])`),
          check.test('username', 'Rejects bad usernames', js`for (const username of ['ab', 'a'.repeat(21), '<script>', 'nyx rio', 42]) {
  const r = validateSignup({ username, email: 'a@b.co', age: 20 })
  expect(r.ok, 'ok for username ' + JSON.stringify(username)).toBe(false)
  expect(typeof r.errors.username, 'errors.username for ' + JSON.stringify(username)).toBe('string')
}`),
          check.test('email', 'Rejects bad emails', js`for (const email of ['nyx', 'nyx@neonhq', 'n y x@neonhq.test', 'a@b.co' + 'x'.repeat(260), null]) {
  const r = validateSignup({ username: 'nyx', email, age: 20 })
  expect(r.ok, 'ok for email ' + JSON.stringify(email).slice(0, 30)).toBe(false)
  expect(typeof r.errors.email, 'errors.email').toBe('string')
}`),
          check.test('age', 'Accepts only whole numbers from 13 to 120', js`for (const age of ['19', 12, 121, 19.5, NaN, undefined]) {
  const r = validateSignup({ username: 'nyx', email: 'a@b.co', age })
  expect(r.ok, 'ok for age ' + String(age) + ' (' + typeof age + ')').toBe(false)
}
expect(validateSignup({ username: 'nyx', email: 'a@b.co', age: 13 }).ok, 'age 13').toBe(true)
expect(validateSignup({ username: 'nyx', email: 'a@b.co', age: 120 }).ok, 'age 120').toBe(true)`),
          check.test('all-errors', 'Reports every problem at once', js`const r = validateSignup({ username: '', email: 'x', age: 5 })
expect(r.ok, 'ok').toBe(false)
expect(Object.keys(r.errors).sort(), 'fields with errors').toEqual(['age', 'email', 'username'])`),
          check.test('not-object', 'Handles bodies that aren\'t objects', js`for (const body of [null, 'username=nyx', [1, 2], 42]) {
  let r
  expect(() => { r = validateSignup(body) }, 'validateSignup(' + JSON.stringify(body) + ')').not.toThrow()
  expect(r.ok, 'ok for ' + JSON.stringify(body)).toBe(false)
}`),
        ],
        hints: [
          'Start by rejecting anything that isn\'t a plain object, then check each field into an errors object. At the end, build value from scratch using only the three allowed fields.',
          'Read each field defensively: typeof body.username === \'string\' ? body.username.trim() : \'\'. For age, Number.isInteger(age) is false for strings, NaN and 19.5.',
          "const USERNAME = /^[A-Za-z0-9_]{3,20}$/\nconst EMAIL = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/\nif (typeof body !== 'object' || body === null || Array.isArray(body)) return { ok: false, errors: { body: 'Send a JSON object.' } }",
        ],
        solution: { html: labPage('Input Gatekeeper', 'validateSignup() stands in for the POST /signup handler.'), css: cyberCss, js: gateSolution },
        explanation: 'An allowlist validator rejects surprises instead of guessing at them, and building the stored value field by field makes mass assignment impossible. Frameworks offer schema libraries for this (Zod, Joi, Pydantic), but the rules they enforce are exactly the ones you just wrote.',
      }),
    ],
  },
]
