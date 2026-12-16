import type { MissionContent } from '../content'
import { check, code, concept, md, q, quiz } from '../builders'
import { cityCss, cityPage } from './shared'

const towerHtml = cityPage('DOM Tower', `  <main>
    <h1>DOM Tower</h1>
    <p id="count">Loading lines…</p>
    <ul id="lines"></ul>
  </main>`)

const switchboardHtml = cityPage('Switchboard', `  <main>
    <h1>Switchboard</h1>
    <section aria-label="Grid power">
      <button id="power" type="button" aria-pressed="false">Power: off</button>
      <p>Level: <output id="level">0</output></p>
      <button id="down" type="button">Lower</button>
      <button id="up" type="button">Raise</button>
    </section>
    <section aria-label="Reports">
      <form id="report">
        <label for="report-text">Report a glitch</label>
        <input id="report-text" name="text" autocomplete="off">
        <button type="submit">Send</button>
      </form>
      <ul id="reports"></ul>
    </section>
  </main>`)

const ghostHtml = cityPage('Ghost Clicks', `  <main>
    <h1>Alert board</h1>
    <button id="add" type="button">Add alert</button>
    <ul id="alerts">
      <li>Rogue signal near Circuit Loop <button class="dismiss" type="button"><span aria-hidden="true">✕</span> Dismiss</button></li>
      <li>Quantum Spur maintenance tonight <button class="dismiss" type="button"><span aria-hidden="true">✕</span> Dismiss</button></li>
    </ul>
  </main>`)

/** JavaScript City, chapter 5: DOM Tower. */
export const CITY_DOM: MissionContent[] = [
  {
    missionId: 'city-dom-1',
    steps: [
      concept('The DOM', md(
        'The browser turns HTML into the **DOM**, a tree of objects your code can read and change.',
        '- Find elements: `document.querySelector(\'#lines\')` (first match), `document.querySelectorAll(\'li\')` (all matches).',
        '- Change text safely with `el.textContent = \'…\'`. It never interprets the text as HTML, so data can\'t inject markup.',
        '- Create elements with `document.createElement(\'li\')` and add them with `parent.append(child)`.',
        '- Classes: `el.classList.add(\'active\')`, `.remove()`, `.toggle()`. Attributes: `el.setAttribute(\'aria-label\', \'…\')`.',
        '',
        'Load scripts with `<script src="script.js" defer>` in the head: `defer` waits until the HTML is parsed, so your elements exist.',
      ), { language: 'js', code: 'const list = document.querySelector(\'#lines\')\nconst item = document.createElement(\'li\')\nitem.textContent = \'Neon Line\'\nitem.classList.add(\'status-on-time\')\nlist.append(item)' }),
      code({
        title: 'Light the tower',
        instructions: md(
          'The tower\'s board is dark. Using the `lines` array in `script.js`:',
          '- Add one `<li>` per line to `#lines`, with the line\'s **name** as its text.',
          '- Give each `<li>` the class `status-` plus its status, e.g. `status-delayed`.',
          '- Replace the text of `#count` with the number of lines, like `4 lines`.',
          '- Use `textContent`, not `innerHTML`, so a strange line name can never inject HTML.',
        ),
        starter: {
          html: towerHtml,
          css: `${cityCss}
.status-on-time { color: #a3ff66; }
.status-delayed { color: #ffaa48; }
.status-suspended { color: #ff4b64; text-decoration: line-through; }
`,
          js: `const lines = [
  { name: 'Neon Line', status: 'on-time' },
  { name: 'Circuit Loop', status: 'delayed' },
  { name: 'Pulse Express', status: 'on-time' },
  { name: 'Quantum <Spur>', status: 'suspended' },
]

const list = document.querySelector('#lines')
// TODO: add an <li> for each line, then update #count
`,
        },
        checks: [
          check.test('items', '#lines has one item per line', 'expect($$(\'#lines li\').length, \'number of <li> in #lines\').toBe(4)'),
          check.test('names', 'Each item shows the line\'s name', 'expect($$(\'#lines li\').map((li) => li.textContent.trim()), \'item texts\').toEqual([\'Neon Line\', \'Circuit Loop\', \'Pulse Express\', \'Quantum <Spur>\'])'),
          check.test('classes', 'Each item has a status- class', 'const items = $$(\'#lines li\')\nexpect(items.length, \'number of items\').toBe(4)\nexpect(items[1].classList.contains(\'status-delayed\'), \'second item has class status-delayed\').toBe(true)\nexpect(items[3].classList.contains(\'status-suspended\'), \'last item has class status-suspended\').toBe(true)'),
          check.test('safe', 'Names are text, not HTML', 'expect($(\'#lines spur\'), \'an injected <spur> element\').toBeNull()'),
          check.test('count', '#count says "4 lines"', 'expect($(\'#count\').textContent.trim(), \'#count text\').toBe(\'4 lines\')'),
        ],
        hints: [
          'Loop over lines (for…of or forEach). For each one, create an element, fill it, style it and append it to list.',
          'document.createElement(\'li\'), then li.textContent = line.name and li.classList.add(\'status-\' + line.status), then list.append(li). Use lines.length for the count.',
          'for (const line of lines) {\n  const li = document.createElement(\'li\')\n  li.textContent = line.name\n  li.classList.add(`status-${line.status}`)\n  list.append(li)\n}\ndocument.querySelector(\'#count\').textContent = `${lines.length} lines`',
        ],
        solution: {
          html: towerHtml,
          css: `${cityCss}
.status-on-time { color: #a3ff66; }
.status-delayed { color: #ffaa48; }
.status-suspended { color: #ff4b64; text-decoration: line-through; }
`,
          js: `const lines = [
  { name: 'Neon Line', status: 'on-time' },
  { name: 'Circuit Loop', status: 'delayed' },
  { name: 'Pulse Express', status: 'on-time' },
  { name: 'Quantum <Spur>', status: 'suspended' },
]

const list = document.querySelector('#lines')
for (const line of lines) {
  const li = document.createElement('li')
  li.textContent = line.name
  li.classList.add(\`status-\${line.status}\`)
  list.append(li)
}
document.querySelector('#count').textContent = \`\${lines.length} lines\`
`,
        },
        explanation: 'createElement + textContent + append builds UI from data without ever parsing strings as HTML, which is what keeps user-supplied text from becoming an injection (XSS) hole.',
      }),
    ],
  },
  {
    missionId: 'city-dom-2',
    steps: [
      concept('Events', md(
        '`el.addEventListener(\'click\', handler)` runs `handler(event)` every time the event happens.',
        '- `click` for buttons, `input` while typing, `change` when a value is committed, `submit` for forms, `keydown` for keys.',
        '- A form\'s `submit` event reloads the page by default. Call `event.preventDefault()` to handle it in JavaScript instead.',
        '- Listening to the form\'s `submit` (not the button\'s `click`) also catches Enter in a text field.',
        '- Keep state in variables and update the page from it, so the two never disagree.',
      ), { language: 'js', code: 'const form = document.querySelector(\'#search\')\nform.addEventListener(\'submit\', (event) => {\n  event.preventDefault()\n  const text = form.elements.q.value.trim()\n  if (!text) return\n  console.log(\'Searching for\', text)\n})' }),
      code({
        title: 'Switchboard',
        instructions: md(
          'Wire up the switchboard:',
          '- **#power** toggles between `Power: on` and `Power: off`, and keeps `aria-pressed` in step (`"true"` when on).',
          '- **Raise** and **Lower** change `#level` by 1, never going below 0 or above 5.',
          '- Submitting **#report** adds the trimmed text as a new `<li>` in `#reports`, clears the field, and does nothing for blank text. The page must not reload.',
        ),
        starter: {
          html: switchboardHtml,
          css: cityCss,
          js: `const power = document.querySelector('#power')
const level = document.querySelector('#level')
const form = document.querySelector('#report')
const field = document.querySelector('#report-text')
const reports = document.querySelector('#reports')

let isOn = false
let currentLevel = 0

power.addEventListener('click', () => {
  isOn = true
  power.textContent = 'Power: on'
})

// TODO: Raise and Lower

form.querySelector('button').addEventListener('click', () => {
  const li = document.createElement('li')
  li.textContent = field.value
  reports.append(li)
})
`,
        },
        checks: [
          check.test('power', 'Power toggles on and off', 'const b = $(\'#power\')\nclick(b)\nexpect(b.textContent.trim(), \'after one click\').toBe(\'Power: on\')\nexpect(b.getAttribute(\'aria-pressed\'), \'aria-pressed after one click\').toBe(\'true\')\nclick(b)\nexpect(b.textContent.trim(), \'after two clicks\').toBe(\'Power: off\')\nexpect(b.getAttribute(\'aria-pressed\'), \'aria-pressed after two clicks\').toBe(\'false\')'),
          check.test('level', 'Raise and Lower change the level', 'const out = $(\'#level\')\nconst start = Number(out.textContent)\nclick($(\'#up\'))\nexpect(Number(out.textContent), \'level after Raise\').toBe(start + 1)\nclick($(\'#down\'))\nexpect(Number(out.textContent), \'level after Lower\').toBe(start)'),
          check.test('clamp', 'The level stays between 0 and 5', 'const out = $(\'#level\')\nfor (let i = 0; i < 8; i++) click($(\'#up\'))\nexpect(out.textContent.trim(), \'level after 8 raises\').toBe(\'5\')\nfor (let i = 0; i < 8; i++) click($(\'#down\'))\nexpect(out.textContent.trim(), \'level after 8 lowers\').toBe(\'0\')'),
          check.test('submit', 'Submitting the form adds a report', 'const before = $$(\'#reports li\').length\ninput($(\'#report-text\'), \'  Sparks at Byte Bridge  \')\nconst e = new Event(\'submit\', { bubbles: true, cancelable: true })\n$(\'#report\').dispatchEvent(e)\nconst items = $$(\'#reports li\')\nexpect(items.length, \'number of reports\').toBe(before + 1)\nexpect(items[items.length - 1].textContent, \'new report text\').toBe(\'Sparks at Byte Bridge\')\nexpect($(\'#report-text\').value, \'the field after sending\').toBe(\'\')\nexpect(e.defaultPrevented, \'the submit event was prevented (no reload)\').toBe(true)'),
          check.test('blank', 'Blank reports are ignored', 'const before = $$(\'#reports li\').length\ninput($(\'#report-text\'), \'   \')\nsubmit($(\'#report\'))\nexpect($$(\'#reports li\').length, \'number of reports\').toBe(before)'),
        ],
        hints: [
          'The power handler only ever turns on. The report listens to the button\'s click, so it never sees the form\'s submit event, never prevents the reload and adds blank text.',
          'Flip state with isOn = !isOn, then set textContent and setAttribute(\'aria-pressed\', String(isOn)). Clamp with Math.min(5, …) and Math.max(0, …). Listen for \'submit\' on the form and call event.preventDefault().',
          'form.addEventListener(\'submit\', (event) => {\n  event.preventDefault()\n  const text = field.value.trim()\n  if (!text) return\n  const li = document.createElement(\'li\')\n  li.textContent = text\n  reports.append(li)\n  field.value = \'\'\n})',
        ],
        solution: {
          html: switchboardHtml,
          css: cityCss,
          js: `const power = document.querySelector('#power')
const level = document.querySelector('#level')
const form = document.querySelector('#report')
const field = document.querySelector('#report-text')
const reports = document.querySelector('#reports')

let isOn = false
let currentLevel = 0

power.addEventListener('click', () => {
  isOn = !isOn
  power.textContent = isOn ? 'Power: on' : 'Power: off'
  power.setAttribute('aria-pressed', String(isOn))
})

function setLevel(next) {
  currentLevel = Math.min(5, Math.max(0, next))
  level.textContent = String(currentLevel)
}
document.querySelector('#up').addEventListener('click', () => setLevel(currentLevel + 1))
document.querySelector('#down').addEventListener('click', () => setLevel(currentLevel - 1))

form.addEventListener('submit', (event) => {
  event.preventDefault()
  const text = field.value.trim()
  if (!text) return
  const li = document.createElement('li')
  li.textContent = text
  reports.append(li)
  field.value = ''
})
`,
        },
        explanation: 'Events drive the page from state: change the variable, then render it. Handling submit on the form, with preventDefault, keeps the keyboard path (Enter) working and stops the reload.',
      }),
    ],
  },
  {
    missionId: 'city-dom-3',
    steps: [
      concept('Event delegation', md(
        'Events **bubble**: a click on a button also fires on its parent, the list, the body… Instead of one listener per item, put **one listener on the container** and work out which item was hit:',
        '- `event.target` is the innermost element clicked: maybe an icon *inside* the button.',
        '- `event.target.closest(\'.dismiss\')` walks up to the nearest matching ancestor (or itself), and returns `null` if there is none.',
        '',
        'Delegation also covers items added **later**, because the container\'s listener is already there.',
      ), { language: 'js', code: 'list.addEventListener(\'click\', (event) => {\n  const button = event.target.closest(\'button.remove\')\n  if (!button) return          // the click was somewhere else\n  button.closest(\'li\').remove()\n})' }),
      quiz('Bubbling basics', [
        q('d3-q1', 'A user clicks the ✕ icon (a span) inside a button. What is event.target?', ['The button', 'The span', 'The list', 'document'], 1,
          'event.target is the innermost element under the pointer: here, the span.'),
        q('d3-q2', 'Why do listeners added with querySelectorAll(...).forEach miss new items?', ['New items do not bubble', 'The listeners were attached only to the items that existed then', 'forEach is asynchronous', 'Buttons cannot have listeners'], 1,
          'Those listeners belong to the old elements. A delegated listener on the container catches events from any child, present or future.'),
      ]),
      code({
        title: 'Ghost clicks',
        instructions: md(
          'The alert board is haunted. Dismiss sometimes does nothing, and new alerts can never be dismissed. Fix it with **event delegation**:',
          '- Use **one** click listener on `#alerts`.',
          '- Clicking a `.dismiss` button, *or anything inside it* such as the ✕ icon, removes that alert\'s `<li>`.',
          '- Alerts added with **Add alert** can be dismissed too.',
          '- Clicking an alert\'s text (not its button) does nothing.',
        ),
        starter: {
          html: ghostHtml,
          css: `${cityCss}
#alerts li { margin-block: 8px; }
.dismiss { margin-left: 8px; padding: 2px 10px; }
`,
          js: `const alerts = document.querySelector('#alerts')
let added = 0

document.querySelector('#add').addEventListener('click', () => {
  added++
  const li = document.createElement('li')
  li.textContent = 'New alert #' + added + ' '
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'dismiss'
  button.innerHTML = '<span aria-hidden="true">✕</span> Dismiss'
  li.append(button)
  alerts.append(li)
})

document.querySelectorAll('.dismiss').forEach((button) => {
  button.addEventListener('click', (event) => {
    if (event.target.tagName === 'BUTTON') event.target.parentElement.remove()
  })
})
`,
        },
        checks: [
          check.test('dismiss', 'Dismiss removes its alert', 'const before = $$(\'#alerts li\').length\nconst first = $(\'#alerts li\')\nclick(first.querySelector(\'.dismiss\'))\nexpect($$(\'#alerts li\').length, \'alerts left\').toBe(before - 1)\nexpect(first.isConnected, \'the clicked alert is still on the page\').toBe(false)'),
          check.test('icon', 'Clicking the ✕ icon inside the button works', 'click($(\'#add\'))\nconst before = $$(\'#alerts li\').length\nclick($(\'#alerts li .dismiss span\'))\nexpect($$(\'#alerts li\').length, \'alerts after clicking the icon\').toBe(before - 1)'),
          check.test('new', 'New alerts can be dismissed', 'click($(\'#add\'))\nconst items = $$(\'#alerts li\')\nconst last = items[items.length - 1]\nclick(last.querySelector(\'.dismiss\'))\nexpect(last.isConnected, \'the new alert is still on the page\').toBe(false)'),
          check.test('text', 'Clicking the alert text does nothing', 'click($(\'#add\'))\nconst before = $$(\'#alerts li\').length\nclick($(\'#alerts li\'))\nexpect($$(\'#alerts li\').length, \'alerts after clicking text\').toBe(before)'),
          check.source('delegated', 'One listener on #alerts uses closest()', 'js', '(?=[\\s\\S]*alerts\\.addEventListener\\(\\s*[\'"]click)(?=[\\s\\S]*\\.closest\\()'),
        ],
        hints: [
          'Two ghosts: when you click the ✕, event.target is the span, so the tagName test fails; and the forEach only reached the buttons that existed when the page loaded.',
          'Delete the forEach. Add alerts.addEventListener(\'click\', …) and inside it find the button with event.target.closest(\'.dismiss\'). Return early if it is null.',
          'alerts.addEventListener(\'click\', (event) => {\n  const button = event.target.closest(\'.dismiss\')\n  if (!button) return\n  button.closest(\'li\').remove()\n})',
        ],
        solution: {
          html: ghostHtml,
          css: `${cityCss}
#alerts li { margin-block: 8px; }
.dismiss { margin-left: 8px; padding: 2px 10px; }
`,
          js: `const alerts = document.querySelector('#alerts')
let added = 0

document.querySelector('#add').addEventListener('click', () => {
  added++
  const li = document.createElement('li')
  li.textContent = 'New alert #' + added + ' '
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'dismiss'
  button.innerHTML = '<span aria-hidden="true">✕</span> Dismiss'
  li.append(button)
  alerts.append(li)
})

alerts.addEventListener('click', (event) => {
  const button = event.target.closest('.dismiss')
  if (!button) return
  button.closest('li').remove()
})
`,
        },
        explanation: 'One delegated listener handles every current and future item, and closest() makes it robust to clicks on nested icons and labels. It is fewer listeners and fewer bugs.',
      }),
    ],
  },
]
