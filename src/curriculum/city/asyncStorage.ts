import type { MissionContent } from '../content'
import { check, code, concept, md, q, quiz } from '../builders'
import { cityCss, cityPage } from './shared'

const statusHtml = cityPage('Grid Status', `  <main>
    <h1>Grid status</h1>
    <p id="grid" role="status">Checking the grid…</p>
  </main>`)

const signalHtml = cityPage('Signal Lost', `  <main>
    <h1>Line monitor</h1>
    <p id="message" role="status"></p>
    <button id="retry" type="button" hidden>Try again</button>
    <ul id="lines"></ul>
  </main>`)

const vaultHtml = cityPage('Vault Keys', `  <main>
    <h1>Vault settings</h1>
    <label><input id="dark" type="checkbox"> Night mode</label>
    <p>Visits: <span id="visits">0</span></p>
  </main>`)

const favouritesHtml = cityPage('Favourite Lines', `  <main>
    <h1>Favourite lines</h1>
    <ul id="lines">
      <li><button class="fav" type="button" data-id="neon" aria-pressed="false">Neon Line</button></li>
      <li><button class="fav" type="button" data-id="circuit" aria-pressed="false">Circuit Loop</button></li>
      <li><button class="fav" type="button" data-id="pulse" aria-pressed="false">Pulse Express</button></li>
    </ul>
    <p id="summary"></p>
  </main>`)

const favouritesCss = `${cityCss}
.fav[aria-pressed="true"] { border-color: #ffaa48; color: #ffaa48; }
`

/** JavaScript City, chapters 6–7: Async Avenue and Storage Vaults. */
export const CITY_ASYNC_STORAGE: MissionContent[] = [
  // ───────────────────────── Async Avenue ─────────────────────────
  {
    missionId: 'city-async-1',
    steps: [
      concept('Promises and async/await', md(
        'Some work finishes **later**: timers, network requests, reading files. JavaScript doesn\'t wait. It gets a **Promise**, an object that will settle as *fulfilled* (with a value) or *rejected* (with an error).',
        '- `await promise` pauses an `async` function until the promise settles, then gives you its value.',
        '- `fetch(url)` returns a promise of a **Response**. `await res.json()` reads its body as data.',
        '- Code after an `async` call (without `await`) runs **before** it finishes.',
        '',
        'DevQuest sandboxes are offline, but the **City API** answers at `/api/…`: `/api/status`, `/api/lines`, `/api/lines/:id` and `/api/alerts`.',
      ), { language: 'js', code: 'async function loadStatus() {\n  const res = await fetch(\'/api/status\')\n  const data = await res.json()\n  console.log(data.grid)   // "unstable"\n}\nloadStatus()\nconsole.log(\'This logs first!\')' }),
      quiz('Promise check', [
        q('a1-q1', 'In what order do these log?', ['A B C', 'A C B', 'B A C', 'C A B'], 1,
          'setTimeout always queues its callback for later, even with 0ms, so C (synchronous) logs before B.', 'console.log(\'A\')\nsetTimeout(() => console.log(\'B\'), 0)\nconsole.log(\'C\')'),
        q('a1-q2', 'What does an async function always return?', ['undefined', 'The value directly', 'A Promise', 'A Response'], 2,
          'An async function wraps whatever it returns in a promise. Callers await it to get the value.'),
        q('a1-q3', 'What is missing here?', ['Nothing', 'await before fetch, so res is a Promise, not a Response', 'A semicolon', 'JSON.parse'], 1,
          'Without await, res is a pending promise, and promises have no json() method.', 'async function load() {\n  const res = fetch(\'/api/lines\')\n  return res.json()\n}'),
      ]),
      code({
        title: 'Grid status',
        instructions: md(
          'The status panel never updates. Write an **async** function `loadGrid()` that:',
          '- fetches `/api/status` and reads the JSON,',
          '- writes `Grid: unstable (87% load)` into `#grid`, using the response\'s `grid` and `load` (a fraction from 0 to 1, shown as a whole percentage),',
          '- **returns** the data object.',
          '',
          'Call it once when the script runs.',
        ),
        starter: {
          html: statusHtml,
          css: cityCss,
          js: `function loadGrid() {
  const res = fetch('/api/status')
  const data = res.json()
  document.querySelector('#grid').textContent = 'Grid: ' + data.grid
  return data
}

loadGrid()
`,
        },
        checks: [
          check.test('async', 'loadGrid() returns a promise of the status data', 'const p = loadGrid()\nexpect(p instanceof Promise, \'loadGrid() returns a Promise\').toBe(true)\nconst data = await p\nexpect(data && data.grid, \'data.grid\').toBe(\'unstable\')'),
          check.test('render', '#grid shows the grid and its load', 'await until(() => $(\'#grid\').textContent.includes(\'%\'), 1500, \'#grid never showed a load percentage.\')\nexpect($(\'#grid\').textContent.trim(), \'#grid text\').toBe(\'Grid: unstable (87% load)\')'),
          check.test('fetch', 'It requests /api/status', 'expect(api.calls.some((c) => c.url.includes(\'/api/status\')), \'a request to /api/status\').toBe(true)'),
          check.source('await', 'Uses async and await', 'js', '(?=[\\s\\S]*\\basync\\b)(?=[\\s\\S]*\\bawait\\s+fetch\\()'),
        ],
        hints: [
          'fetch and res.json() both return promises. Without await, res is a pending promise and calling json() on it throws.',
          'Mark the function async, then await fetch(…) and await res.json(). Math.round(data.load * 100) gives the percentage.',
          'async function loadGrid() {\n  const res = await fetch(\'/api/status\')\n  const data = await res.json()\n  document.querySelector(\'#grid\').textContent = `Grid: ${data.grid} (${Math.round(data.load * 100)}% load)`\n  return data\n}',
        ],
        solution: {
          html: statusHtml,
          css: cityCss,
          js: `async function loadGrid() {
  const res = await fetch('/api/status')
  const data = await res.json()
  const percent = Math.round(data.load * 100)
  document.querySelector('#grid').textContent = \`Grid: \${data.grid} (\${percent}% load)\`
  return data
}

loadGrid()
`,
        },
        explanation: 'await turns promise-based code back into top-to-bottom steps. An async function always returns a promise, so callers (and tests) can await its result too.',
      }),
    ],
  },
  {
    missionId: 'city-async-2',
    steps: [
      concept('When the network fails', md(
        'Networks fail in two different ways, and you must handle **both**:',
        '1. **The request fails**: offline, a dropped connection. `fetch` rejects, so wrap it in `try { … } catch (error) { … }`.',
        '2. **The server answers with an error** (404, 500…). `fetch` does **not** reject for these! Check `res.ok` (true for 200–299) and throw yourself.',
        '',
        'Good async UI always has a **loading** state, an **error** state with a way to retry, and a **success** state. `finally { … }` runs either way, which is useful for clearing "Loading…".',
      ), { language: 'js', code: 'try {\n  const res = await fetch(\'/api/lines\')\n  if (!res.ok) throw new Error(`Server said ${res.status}`)\n  const lines = await res.json()\n  render(lines)\n} catch (error) {\n  showError(\'Could not load lines.\')\n}' }),
      code({
        title: 'Signal lost',
        instructions: md(
          'When the City API hiccups, the monitor crashes with an unhandled error. Make `loadLines()` resilient:',
          '- While loading, `#message` says `Loading…`.',
          '- On success, list each line\'s name in `#lines`, clear `#message` and keep `#retry` hidden.',
          '- If the server answers with an error status **or** the request fails, `#message` says `Could not load lines.` and `#retry` is shown.',
          '- Clicking **Try again** loads again, and works.',
        ),
        starter: {
          html: signalHtml,
          css: cityCss,
          js: `const message = document.querySelector('#message')
const retry = document.querySelector('#retry')
const list = document.querySelector('#lines')

async function loadLines() {
  const res = await fetch('/api/lines')
  const lines = await res.json()
  list.replaceChildren()
  for (const line of lines) {
    const li = document.createElement('li')
    li.textContent = line.name
    list.append(li)
  }
}

loadLines()
`,
        },
        checks: [
          check.test('success', 'Lines load and show', 'await until(() => $$(\'#lines li\').length === 5, 1500, \'The five lines never appeared.\')\nexpect($(\'#lines li\').textContent, \'first line\').toBe(\'Neon Line\')\nexpect($(\'#retry\').hidden, \'#retry hidden after success\').toBe(true)'),
          check.test('loading', 'Shows Loading… while waiting', 'expect(api.calls.length, \'requests made at start\').toBeGreaterThan(0)\nconst text = await until(() => $(\'#message\').textContent.trim() === \'Loading…\' && \'ok\', 100, \'#message did not say "Loading…" while the request was in flight.\')\nexpect(text).toBe(\'ok\')', { before: 'api.delayMs = 400' }),
          check.test('server-error', 'A server error shows a message and Try again', 'await until(() => !$(\'#retry\').hidden, 1500, \'#retry never appeared after a 500 error.\')\nexpect($(\'#message\').textContent.trim(), \'#message\').toBe(\'Could not load lines.\')', { before: 'api.failNext(500)' }),
          check.test('dropped', 'A dropped connection is handled too', 'await until(() => !$(\'#retry\').hidden, 1500, \'#retry never appeared after the connection dropped.\')\nexpect($(\'#message\').textContent.trim(), \'#message\').toBe(\'Could not load lines.\')', { before: 'api.dropNext()' }),
          check.test('retry', 'Try again recovers', 'await until(() => !$(\'#retry\').hidden, 1500, \'#retry never appeared after a 503 error.\')\nclick($(\'#retry\'))\nawait until(() => $$(\'#lines li\').length === 5, 1500, \'The lines never loaded after Try again.\')\nexpect($(\'#retry\').hidden, \'#retry hidden after recovering\').toBe(true)\nexpect($(\'#message\').textContent.trim(), \'#message after recovering\').toBe(\'\')', { before: 'api.failNext(503)' }),
        ],
        hints: [
          'fetch only rejects when the request itself fails. A 500 still resolves, so the code goes on to treat an error body as the list. Neither case is caught.',
          'Set the loading message first, then put the fetch inside try/catch. After fetch, if (!res.ok) throw new Error(…). In catch, set the message and retry.hidden = false. Add a click listener on retry that calls loadLines().',
          'message.textContent = \'Loading…\'\nretry.hidden = true\ntry {\n  const res = await fetch(\'/api/lines\')\n  if (!res.ok) throw new Error(\'HTTP \' + res.status)\n  // …render…\n  message.textContent = \'\'\n} catch {\n  message.textContent = \'Could not load lines.\'\n  retry.hidden = false\n}',
        ],
        solution: {
          html: signalHtml,
          css: cityCss,
          js: `const message = document.querySelector('#message')
const retry = document.querySelector('#retry')
const list = document.querySelector('#lines')

async function loadLines() {
  message.textContent = 'Loading…'
  retry.hidden = true
  try {
    const res = await fetch('/api/lines')
    if (!res.ok) throw new Error('The City API answered ' + res.status)
    const lines = await res.json()
    list.replaceChildren()
    for (const line of lines) {
      const li = document.createElement('li')
      li.textContent = line.name
      list.append(li)
    }
    message.textContent = ''
  } catch (error) {
    console.warn(error.message)
    message.textContent = 'Could not load lines.'
    retry.hidden = false
  }
}

retry.addEventListener('click', loadLines)
loadLines()
`,
        },
        explanation: 'fetch rejects only for network failures; HTTP errors resolve normally, so checking res.ok is your job. One try/catch then covers both, and the retry path reuses the same function.',
      }),
    ],
  },

  // ───────────────────────── Storage Vaults ─────────────────────────
  {
    missionId: 'city-storage-1',
    steps: [
      concept('localStorage and JSON', md(
        '`localStorage` keeps small bits of data in the browser across visits:',
        '- `localStorage.setItem(\'key\', \'value\')` and `localStorage.getItem(\'key\')` (`null` when missing).',
        '- It stores **strings only**. Save other values with `JSON.stringify(value)` and read them back with `JSON.parse(text)`.',
        '- `sessionStorage` works the same but forgets everything when the tab closes.',
        '- Never store secrets or tokens in it: any script on the page can read it.',
      ), { language: 'js', code: 'const settings = { theme: \'dark\', volume: 7 }\nlocalStorage.setItem(\'settings\', JSON.stringify(settings))\n\nconst saved = JSON.parse(localStorage.getItem(\'settings\') ?? \'{}\')\nconsole.log(saved.volume) // 7' }),
      quiz('Storage check', [
        q('st1-q1', 'What does this log?', ['3', '"3"', '"[object Object]"', 'null'], 2,
          'setItem converts values to strings, and an object\'s default string is "[object Object]". Use JSON.stringify.', 'localStorage.setItem(\'s\', { level: 3 })\nconsole.log(localStorage.getItem(\'s\'))'),
        q('st1-q2', 'What does getItem return for a key that was never set?', ['undefined', '""', 'null', 'It throws'], 2,
          'A missing key gives null, so provide a fallback: getItem(key) ?? default.'),
      ]),
      code({
        title: 'Vault keys',
        instructions: md(
          'The vault forgets everything on every visit. Persist two settings:',
          '- **Night mode**: when `#dark` changes, save `\'true\'` or `\'false\'` under the key `vault:dark` and toggle the class `dark` on `<body>`. On load, restore both the checkbox and the class.',
          '- **Visits**: on every load, add 1 to the number stored under `vault:visits` (start from 0), save it, and show it in `#visits`.',
        ),
        starter: {
          html: vaultHtml,
          css: `${cityCss}
body.dark { background: #000; }
`,
          js: `const dark = document.querySelector('#dark')

dark.addEventListener('change', () => {
  document.body.classList.toggle('dark', dark.checked)
})

let visits = 0
visits++
document.querySelector('#visits').textContent = visits
`,
        },
        checks: [
          check.test('save-dark', 'Night mode is saved', 'const box = $(\'#dark\')\nbox.checked = true\nbox.dispatchEvent(new Event(\'change\', { bubbles: true }))\nexpect(storage.get(\'vault:dark\'), \'vault:dark after ticking\').toBe(\'true\')\nexpect(document.body.classList.contains(\'dark\'), \'body has class dark\').toBe(true)\nbox.checked = false\nbox.dispatchEvent(new Event(\'change\', { bubbles: true }))\nexpect(storage.get(\'vault:dark\'), \'vault:dark after unticking\').toBe(\'false\')'),
          check.test('first-visit', 'A first visit counts 1', 'expect($(\'#visits\').textContent.trim(), \'#visits\').toBe(\'1\')\nexpect(storage.get(\'vault:visits\'), \'vault:visits\').toBe(\'1\')'),
          check.test('restore-dark', 'Night mode is restored on load', 'expect($(\'#dark\').checked, \'#dark is ticked\').toBe(true)\nexpect(document.body.classList.contains(\'dark\'), \'body has class dark\').toBe(true)', { storage: { 'vault:dark': 'true' } }),
          check.test('count-visits', 'Visits keep counting', 'expect($(\'#visits\').textContent.trim(), \'#visits\').toBe(\'5\')\nexpect(storage.get(\'vault:visits\'), \'vault:visits\').toBe(\'5\')', { storage: { 'vault:visits': '4' } }),
        ],
        hints: [
          'Nothing reads from or writes to localStorage yet, so every load starts from scratch. Remember that storage holds strings: \'true\' and \'4\', not true and 4.',
          'In the change handler, localStorage.setItem(\'vault:dark\', String(dark.checked)). On load, compare getItem(\'vault:dark\') === \'true\'. For visits, Number(localStorage.getItem(\'vault:visits\') ?? 0) + 1.',
          'dark.checked = localStorage.getItem(\'vault:dark\') === \'true\'\ndocument.body.classList.toggle(\'dark\', dark.checked)\n\nconst visits = Number(localStorage.getItem(\'vault:visits\') ?? 0) + 1\nlocalStorage.setItem(\'vault:visits\', String(visits))',
        ],
        solution: {
          html: vaultHtml,
          css: `${cityCss}
body.dark { background: #000; }
`,
          js: `const dark = document.querySelector('#dark')

dark.checked = localStorage.getItem('vault:dark') === 'true'
document.body.classList.toggle('dark', dark.checked)

dark.addEventListener('change', () => {
  document.body.classList.toggle('dark', dark.checked)
  localStorage.setItem('vault:dark', String(dark.checked))
})

const visits = Number(localStorage.getItem('vault:visits') ?? 0) + 1
localStorage.setItem('vault:visits', String(visits))
document.querySelector('#visits').textContent = String(visits)
`,
        },
        explanation: 'Read saved state on load, write it whenever it changes, and convert explicitly between strings and real values, because storage only ever holds strings.',
      }),
    ],
  },
  {
    missionId: 'city-storage-2',
    steps: [
      concept('Storing structured data safely', md(
        'Lists and objects go in as JSON: `JSON.stringify([\'neon\'])` → `\'["neon"]\'`.',
        '',
        'Stored data can be **missing, old or corrupted** (a different app version, a manual edit). `JSON.parse` throws on bad text, and the value might not have the shape you expect. Load defensively:',
      ), { language: 'js', code: 'function loadList(key) {\n  try {\n    const value = JSON.parse(localStorage.getItem(key) ?? \'[]\')\n    return Array.isArray(value) ? value : []\n  } catch {\n    return []   // corrupted: start fresh instead of crashing\n  }\n}' }),
      code({
        title: 'Persistent favourites',
        instructions: md(
          'Riders can star their favourite lines. Make favourites survive a reload:',
          '- Keep the favourite ids in an array saved as JSON under `city:favs`.',
          '- Clicking a `.fav` button toggles its line (use **one** delegated listener on `#lines`), updates its `aria-pressed`, and saves.',
          '- On load, restore every button\'s `aria-pressed` from storage.',
          '- `#summary` shows `2 favourites` (or `1 favourite`, `0 favourites`).',
          '- If the stored value is corrupted, start with no favourites instead of crashing.',
        ),
        starter: {
          html: favouritesHtml,
          css: favouritesCss,
          js: `let favs = JSON.parse(localStorage.getItem('city:favs'))

document.querySelector('#lines').addEventListener('click', (event) => {
  const button = event.target.closest('.fav')
  if (!button) return
  favs.push(button.dataset.id)
  button.setAttribute('aria-pressed', 'true')
})
`,
        },
        checks: [
          check.test('toggle', 'Clicking toggles a favourite and saves it', 'const neon = $(\'.fav[data-id="neon"]\')\nclick(neon)\nexpect(neon.getAttribute(\'aria-pressed\'), \'Neon aria-pressed after a click\').toBe(\'true\')\nexpect(JSON.parse(storage.get(\'city:favs\')), \'saved city:favs\').toEqual([\'neon\'])\nclick(neon)\nexpect(neon.getAttribute(\'aria-pressed\'), \'Neon aria-pressed after a second click\').toBe(\'false\')\nexpect(JSON.parse(storage.get(\'city:favs\')), \'saved city:favs\').toEqual([])'),
          check.test('summary', 'The summary counts favourites', 'expect($(\'#summary\').textContent.trim(), \'#summary at start\').toBe(\'0 favourites\')\nclick($(\'.fav[data-id="pulse"]\'))\nexpect($(\'#summary\').textContent.trim(), \'#summary after one\').toBe(\'1 favourite\')\nclick($(\'.fav[data-id="circuit"]\'))\nexpect($(\'#summary\').textContent.trim(), \'#summary after two\').toBe(\'2 favourites\')'),
          check.test('restore', 'Favourites are restored on load', 'expect($(\'.fav[data-id="circuit"]\').getAttribute(\'aria-pressed\'), \'Circuit aria-pressed\').toBe(\'true\')\nexpect($(\'.fav[data-id="pulse"]\').getAttribute(\'aria-pressed\'), \'Pulse aria-pressed\').toBe(\'true\')\nexpect($(\'.fav[data-id="neon"]\').getAttribute(\'aria-pressed\'), \'Neon aria-pressed\').toBe(\'false\')\nexpect($(\'#summary\').textContent.trim(), \'#summary\').toBe(\'2 favourites\')', { storage: { 'city:favs': '["circuit","pulse"]' } }),
          check.test('corrupt', 'Corrupted storage starts fresh', 'expect($(\'#summary\').textContent.trim(), \'#summary\').toBe(\'0 favourites\')\nclick($(\'.fav[data-id="neon"]\'))\nexpect(JSON.parse(storage.get(\'city:favs\')), \'saved city:favs\').toEqual([\'neon\'])', { storage: { 'city:favs': '{not json' } }),
          check.source('stringify', 'Saves with JSON.stringify', 'js', 'JSON\\.stringify\\('),
        ],
        hints: [
          'On a first visit getItem returns null, so favs is null and push throws. Clicking never removes, never saves and never updates the summary, and bad JSON crashes the whole script.',
          'Load with try/catch and Array.isArray, falling back to []. In the click handler, add or remove the id (includes, filter), then call a render() that updates every button and the summary, and save with JSON.stringify.',
          'function render() {\n  for (const b of document.querySelectorAll(\'.fav\')) b.setAttribute(\'aria-pressed\', String(favs.includes(b.dataset.id)))\n  document.querySelector(\'#summary\').textContent = `${favs.length} ${favs.length === 1 ? \'favourite\' : \'favourites\'}`\n}',
        ],
        solution: {
          html: favouritesHtml,
          css: favouritesCss,
          js: `const KEY = 'city:favs'

function loadFavs() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

let favs = loadFavs()

function render() {
  for (const button of document.querySelectorAll('.fav')) {
    button.setAttribute('aria-pressed', String(favs.includes(button.dataset.id)))
  }
  const word = favs.length === 1 ? 'favourite' : 'favourites'
  document.querySelector('#summary').textContent = \`\${favs.length} \${word}\`
}

document.querySelector('#lines').addEventListener('click', (event) => {
  const button = event.target.closest('.fav')
  if (!button) return
  const id = button.dataset.id
  favs = favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id]
  localStorage.setItem(KEY, JSON.stringify(favs))
  render()
})

render()
`,
        },
        explanation: 'State lives in one array; render() derives the whole UI from it; every change saves it. Defensive loading (try/catch + shape check) means a bad stored value costs the rider their favourites, not the whole app.',
      }),
    ],
  },
]
