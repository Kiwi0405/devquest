import type { BossContent } from '../content'
import { check, md } from '../builders'
import { cityCss, cityPage } from './shared'

const boardHtml = cityPage('Transit Board', `  <header>
    <h1>Neon Haven Transit</h1>
    <p>Favourites: <span id="fav-count">0</span></p>
  </header>
  <main>
    <label for="filter">Filter lines</label>
    <input id="filter" type="search" autocomplete="off">
    <p id="status" role="status"></p>
    <button id="retry" type="button" hidden>Try again</button>
    <ul id="lines"></ul>
    <section id="details" aria-live="polite"></section>
  </main>`)

const boardCss = `${cityCss}
#lines {
  list-style: none;
  padding: 0;
  display: grid;
  gap: 8px;
}

#lines li {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  border: 1px solid #3a4670;
  border-radius: 10px;
}

.badge {
  margin-left: auto;
  font-size: 0.85em;
  color: #b7c0e0;
}

.fav[aria-pressed="true"] {
  border-color: #ffaa48;
  color: #ffaa48;
}
`

/** Rogue Signal: a transit board app built from an empty script, defeated only by working behaviour. */
export const CITY_BOSS: BossContent = {
  worldId: 'city',
  briefing: md(
    'The **Rogue Signal** has wiped the city\'s transit board. Riders are stranded. Rebuild the board\'s JavaScript so it survives everything the Signal throws at it.',
    '',
    'The HTML and CSS are ready. Write `script.js`:',
    '- **Load**: fetch `/api/lines`. While waiting, `#status` says `Loading…`.',
    '- **Render**: one `<li data-id="…">` per line in `#lines`, containing a `.name` button with the line\'s name, a `.badge` with its status, and a `.fav` button with `aria-pressed`. Then `#status` shows the count, like `5 lines`.',
    '- **Filter**: typing in `#filter` hides lines whose name doesn\'t contain the text (any case), using the `hidden` property. `#status` shows `2 lines`, `1 line`, or `No lines match`.',
    '- **Favourites**: one delegated click listener on `#lines`. A `.fav` button toggles its line, keeps `aria-pressed` in step, saves the ids as JSON under `rogue:favs`, and updates `#fav-count`. Restore them on load; corrupted storage means no favourites, not a crash.',
    '- **Details**: clicking a `.name` button fetches `/api/lines/<id>` and shows the line\'s name in an `h2` and each station in an `li` inside `#details`.',
    '- **Survive the Signal**: if the API answers with an error or the connection drops, `#status` says `Could not reach the City API.` and `#retry` appears. **Try again** reloads and hides it.',
    '',
    'Bosses offer **hints only**: there is no solution to reveal. Every skill you need came from JavaScript City.',
  ),
  starter: {
    html: boardHtml,
    css: boardCss,
    js: `// The Rogue Signal wiped this file. Rebuild the transit board.
const list = document.querySelector('#lines')
const statusText = document.querySelector('#status')
const retry = document.querySelector('#retry')
const filter = document.querySelector('#filter')
const details = document.querySelector('#details')
const favCount = document.querySelector('#fav-count')
`,
  },
  checks: [
    check.labels('The filter field has a label'),
    check.test('loading', 'Shows Loading… while the lines load', 'const ok = await until(() => $(\'#status\').textContent.trim() === \'Loading…\' && \'ok\', 100, \'#status did not say "Loading…" while the request was in flight.\')\nexpect(ok).toBe(\'ok\')', { before: 'api.delayMs = 400' }),
    check.test('render', 'Renders one item per line', 'await until(() => $$(\'#lines li\').length === 5, 1500, \'#lines never showed the five lines.\')\nconst first = $(\'#lines li\')\nexpect(first.dataset.id, \'first item data-id\').toBe(\'neon\')\nexpect(first.querySelector(\'.name\') && first.querySelector(\'.name\').textContent.trim(), \'first .name\').toBe(\'Neon Line\')\nexpect(first.querySelector(\'.badge\') && first.querySelector(\'.badge\').textContent.trim(), \'first .badge\').toBe(\'on-time\')'),
    check.test('buttons', 'Names and favourites are real buttons', 'await until(() => $$(\'#lines li\').length === 5, 1500, \'#lines never showed the five lines.\')\nexpect($$(\'#lines li button.name\').length, \'button.name elements\').toBe(5)\nexpect($$(\'#lines li button.fav\').length, \'button.fav elements\').toBe(5)\nexpect($$(\'#lines .fav\').every((b) => b.getAttribute(\'aria-pressed\') === \'false\'), \'every .fav starts with aria-pressed="false"\').toBe(true)'),
    check.test('count', '#status shows the number of lines', 'await until(() => $$(\'#lines li\').length === 5, 1500, \'#lines never showed the five lines.\')\nexpect($(\'#status\').textContent.trim(), \'#status\').toBe(\'5 lines\')'),
    check.test('filter', 'The filter hides lines that don\'t match', 'await until(() => $$(\'#lines li\').length === 5, 1500, \'#lines never showed the five lines.\')\nconst visible = () => $$(\'#lines li\').filter((li) => !li.hidden).map((li) => li.dataset.id)\ninput($(\'#filter\'), \'LINE\')\nexpect(visible(), \'visible lines for "LINE"\').toEqual([\'neon\'])\nexpect($(\'#status\').textContent.trim(), \'#status for one match\').toBe(\'1 line\')\ninput($(\'#filter\'), \'s\')\nexpect(visible(), \'visible lines for "s"\').toEqual([\'pulse\', \'quantum\'])\nexpect($(\'#status\').textContent.trim(), \'#status for two matches\').toBe(\'2 lines\')'),
    check.test('filter-none', 'An unmatched filter says so, and clearing it restores everything', 'await until(() => $$(\'#lines li\').length === 5, 1500, \'#lines never showed the five lines.\')\ninput($(\'#filter\'), \'zzz\')\nexpect($(\'#status\').textContent.trim(), \'#status\').toBe(\'No lines match\')\ninput($(\'#filter\'), \'\')\nexpect($$(\'#lines li\').filter((li) => !li.hidden).length, \'visible lines after clearing\').toBe(5)\nexpect($(\'#status\').textContent.trim(), \'#status after clearing\').toBe(\'5 lines\')'),
    check.test('fav-toggle', 'A favourite toggles and saves', 'await until(() => $$(\'#lines li\').length === 5, 1500, \'#lines never showed the five lines.\')\nconst fav = $(\'#lines li[data-id="pulse"] .fav\')\nclick(fav)\nexpect(fav.getAttribute(\'aria-pressed\'), \'aria-pressed after a click\').toBe(\'true\')\nexpect(JSON.parse(storage.get(\'rogue:favs\') || \'null\'), \'saved rogue:favs\').toEqual([\'pulse\'])\nexpect($(\'#fav-count\').textContent.trim(), \'#fav-count\').toBe(\'1\')\nclick(fav)\nexpect(fav.getAttribute(\'aria-pressed\'), \'aria-pressed after a second click\').toBe(\'false\')\nexpect(JSON.parse(storage.get(\'rogue:favs\')), \'saved rogue:favs\').toEqual([])\nexpect($(\'#fav-count\').textContent.trim(), \'#fav-count\').toBe(\'0\')'),
    check.test('fav-filtered', 'Favourites survive filtering', 'await until(() => $$(\'#lines li\').length === 5, 1500, \'#lines never showed the five lines.\')\nclick($(\'#lines li[data-id="ember"] .fav\'))\ninput($(\'#filter\'), \'neon\')\ninput($(\'#filter\'), \'\')\nexpect($(\'#lines li[data-id="ember"] .fav\').getAttribute(\'aria-pressed\'), \'Ember aria-pressed after filtering\').toBe(\'true\')\nclick($(\'#lines li[data-id="ember"] .fav\'))'),
    check.test('fav-restore', 'Favourites are restored on load', 'await until(() => $$(\'#lines li\').length === 5, 1500, \'#lines never showed the five lines.\')\nexpect($(\'#lines li[data-id="circuit"] .fav\').getAttribute(\'aria-pressed\'), \'Circuit aria-pressed\').toBe(\'true\')\nexpect($(\'#lines li[data-id="ember"] .fav\').getAttribute(\'aria-pressed\'), \'Ember aria-pressed\').toBe(\'true\')\nexpect($(\'#lines li[data-id="neon"] .fav\').getAttribute(\'aria-pressed\'), \'Neon aria-pressed\').toBe(\'false\')\nexpect($(\'#fav-count\').textContent.trim(), \'#fav-count\').toBe(\'2\')', { storage: { 'rogue:favs': '["circuit","ember"]' } }),
    check.test('fav-corrupt', 'Corrupted favourites don\'t crash the board', 'await until(() => $$(\'#lines li\').length === 5, 1500, \'The board crashed: the lines never appeared.\')\nexpect($(\'#fav-count\').textContent.trim(), \'#fav-count\').toBe(\'0\')', { storage: { 'rogue:favs': '{"oops":' } }),
    check.test('details', 'Clicking a name shows its stations', 'await until(() => $$(\'#lines li\').length === 5, 1500, \'#lines never showed the five lines.\')\nclick($(\'#lines li[data-id="circuit"] .name\'))\nawait until(() => $$(\'#details li\').length === 3, 1500, \'#details never listed the Circuit Loop stations.\')\nexpect($(\'#details h2\') && $(\'#details h2\').textContent.trim(), \'#details h2\').toBe(\'Circuit Loop\')\nexpect($$(\'#details li\').map((li) => li.textContent.trim()), \'stations\').toEqual([\'Server Row\', \'Cache Corner\', \'Byte Bridge\'])\nexpect(api.calls.some((c) => /\\/api\\/lines\\/circuit$/.test(c.url)), \'a request to /api/lines/circuit\').toBe(true)'),
    check.test('details-replace', 'Details replace the previous line\'s', 'await until(() => $$(\'#lines li\').length === 5, 1500, \'#lines never showed the five lines.\')\nclick($(\'#lines li[data-id="quantum"] .name\'))\nawait until(() => $(\'#details h2\') && $(\'#details h2\').textContent.trim() === \'Quantum Spur\', 1500, \'#details never showed Quantum Spur.\')\nexpect($$(\'#details li\').map((li) => li.textContent.trim()), \'stations\').toEqual([\'Qubit Quay\', \'Flux Field\'])\nexpect($$(\'#details h2\').length, \'h2 elements in #details\').toBe(1)'),
    check.test('server-error', 'Survives a server error', 'await until(() => !$(\'#retry\').hidden, 1500, \'#retry never appeared after a 500 error.\')\nexpect($(\'#status\').textContent.trim(), \'#status\').toBe(\'Could not reach the City API.\')', { before: 'api.failNext(500)' }),
    check.test('dropped', 'Survives a dropped connection', 'await until(() => !$(\'#retry\').hidden, 1500, \'#retry never appeared after the connection dropped.\')\nexpect($(\'#status\').textContent.trim(), \'#status\').toBe(\'Could not reach the City API.\')', { before: 'api.dropNext()' }),
    check.test('retry', 'Try again recovers', 'await until(() => !$(\'#retry\').hidden, 1500, \'#retry never appeared after a 503 error.\')\nclick($(\'#retry\'))\nawait until(() => $$(\'#lines li\').length === 5, 1500, \'The lines never loaded after Try again.\')\nexpect($(\'#retry\').hidden, \'#retry hidden after recovering\').toBe(true)\nexpect($(\'#status\').textContent.trim(), \'#status after recovering\').toBe(\'5 lines\')', { before: 'api.failNext(503)' }),
    check.test('retry-once', 'Try again doesn\'t duplicate lines', 'await until(() => !$(\'#retry\').hidden, 1500, \'#retry never appeared after a 500 error.\')\nclick($(\'#retry\'))\nawait until(() => $$(\'#lines li\').length >= 5, 1500, \'The lines never loaded after Try again.\')\nawait wait(250)\nexpect($$(\'#lines li\').length, \'number of items\').toBe(5)', { before: 'api.failNext(500)' }),
    check.source('async', 'Uses async/await', 'js', '(?=[\\s\\S]*\\basync\\b)(?=[\\s\\S]*\\bawait\\b)'),
    check.source('ok', 'Checks res.ok (or the status)', 'js', '\\.(ok|status)\\b'),
    check.source('json', 'Saves favourites with JSON.stringify', 'js', 'JSON\\.stringify\\('),
  ],
  hints: [
    'Build it in layers and run often: first fetch and render, then the count, then filtering, favourites, details, and finally the error path. Keep the lines and favourites in variables, and write one render() that updates the page from them.',
    'Wrap the fetch in try/catch and throw when !res.ok. Filtering sets li.hidden = !name.toLowerCase().includes(text.toLowerCase()). One listener on #lines uses event.target.closest(\'.fav\') and closest(\'.name\') to tell the buttons apart; li.dataset.id names the line.',
    'Load favourites defensively: try { const v = JSON.parse(localStorage.getItem(\'rogue:favs\') ?? \'[]\'); favs = Array.isArray(v) ? v : [] } catch { favs = [] }. For details, replace the section\'s content each time with details.replaceChildren(h2, ul).',
  ],
  referenceSolution: {
    html: boardHtml,
    css: boardCss,
    js: `const list = document.querySelector('#lines')
const statusText = document.querySelector('#status')
const retry = document.querySelector('#retry')
const filter = document.querySelector('#filter')
const details = document.querySelector('#details')
const favCount = document.querySelector('#fav-count')
const FAVS_KEY = 'rogue:favs'

let lines = []
let favs = loadFavs()

function loadFavs() {
  try {
    const value = JSON.parse(localStorage.getItem(FAVS_KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

function plural(n) {
  return n === 1 ? '1 line' : n + ' lines'
}

function render() {
  const text = filter.value.trim().toLowerCase()
  let shown = 0
  for (const li of list.children) {
    const line = lines.find((l) => l.id === li.dataset.id)
    li.hidden = !line.name.toLowerCase().includes(text)
    if (!li.hidden) shown++
    li.querySelector('.fav').setAttribute('aria-pressed', String(favs.includes(line.id)))
  }
  statusText.textContent = shown ? plural(shown) : 'No lines match'
  favCount.textContent = String(favs.length)
}

function buildItem(line) {
  const li = document.createElement('li')
  li.dataset.id = line.id
  const name = document.createElement('button')
  name.type = 'button'
  name.className = 'name'
  name.textContent = line.name
  const badge = document.createElement('span')
  badge.className = 'badge'
  badge.textContent = line.status
  const fav = document.createElement('button')
  fav.type = 'button'
  fav.className = 'fav'
  fav.setAttribute('aria-label', 'Favourite ' + line.name)
  fav.textContent = '★'
  li.append(name, badge, fav)
  return li
}

async function loadLines() {
  statusText.textContent = 'Loading…'
  retry.hidden = true
  try {
    const res = await fetch('/api/lines')
    if (!res.ok) throw new Error('The City API answered ' + res.status)
    lines = await res.json()
    list.replaceChildren(...lines.map(buildItem))
    render()
  } catch (error) {
    console.warn(error.message)
    statusText.textContent = 'Could not reach the City API.'
    retry.hidden = false
  }
}

async function showDetails(id) {
  try {
    const res = await fetch('/api/lines/' + encodeURIComponent(id))
    if (!res.ok) throw new Error('The City API answered ' + res.status)
    const line = await res.json()
    const heading = document.createElement('h2')
    heading.textContent = line.name
    const stations = document.createElement('ul')
    for (const station of line.stations) {
      const li = document.createElement('li')
      li.textContent = station
      stations.append(li)
    }
    details.replaceChildren(heading, stations)
  } catch {
    details.textContent = 'Could not load that line.'
  }
}

list.addEventListener('click', (event) => {
  const item = event.target.closest('li')
  if (!item) return
  if (event.target.closest('.fav')) {
    const id = item.dataset.id
    favs = favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id]
    localStorage.setItem(FAVS_KEY, JSON.stringify(favs))
    render()
  } else if (event.target.closest('.name')) {
    showDetails(item.dataset.id)
  }
})

filter.addEventListener('input', render)
retry.addEventListener('click', loadLines)
loadLines()
`,
  },
}
