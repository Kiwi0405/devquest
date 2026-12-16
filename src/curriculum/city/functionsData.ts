import type { MissionContent } from '../content'
import { check, code, concept, md, q, quiz } from '../builders'

/** JavaScript City, chapters 3–4: Function Factory and Data District. All console-only (no HTML). */
export const CITY_FUNCTIONS_DATA: MissionContent[] = [
  // ───────────────────────── Function Factory ─────────────────────────
  {
    missionId: 'city-functions-1',
    steps: [
      concept('Functions', md(
        'A **function** packages logic behind a name so you can reuse it with different inputs (**parameters**) and get a result back with `return`.',
        '- Declaration: `function add(a, b) { return a + b }`. It is hoisted, so you can call it above where it is written.',
        '- Arrow function: `const add = (a, b) => a + b`. With a single expression, the value is returned automatically.',
        '- Default parameters: `function greet(name = \'traveller\') { … }`.',
        '- A function without `return` gives back `undefined`. Logging a value is not the same as returning it.',
      ), { language: 'js', code: 'function formatXp(xp) {\n  return xp + \' XP\'\n}\nconst double = (n) => n * 2\n\nconsole.log(formatXp(double(25))) // "50 XP"' }),
      code({
        title: 'Function factory',
        instructions: md(
          'The factory\'s machines need three functions:',
          '- `formatFare(cents)` returns a dollar label: `formatFare(250)` → `\'$2.50\'`, `formatFare(5)` → `\'$0.05\'`.',
          '- `isPeak(hour)` returns `true` for hours 7–9 and 16–18 (inclusive), otherwise `false`.',
          '- An **arrow function** `fareFor` taking `(hour, baseCents = 250)` returns the fare in cents: double the base at peak times, the base otherwise. Use `isPeak` inside it.',
        ),
        starter: {
          html: '', css: '',
          js: `function formatFare(cents) {
  console.log('$' + cents / 100)
}

function isPeak(hour) {
  // TODO
}

// TODO: const fareFor = …

console.log(formatFare(250))
`,
        },
        checks: [
          check.test('format', 'formatFare(250) returns \'$2.50\'', 'expect(formatFare(250), \'formatFare(250)\').toBe(\'$2.50\')\nexpect(formatFare(5), \'formatFare(5)\').toBe(\'$0.05\')'),
          check.test('peak', 'isPeak() knows the rush hours', 'for (const h of [7, 8, 9, 16, 17, 18]) expect(isPeak(h), \'isPeak(\' + h + \')\').toBe(true)\nfor (const h of [0, 6, 10, 12, 15, 19, 23]) expect(isPeak(h), \'isPeak(\' + h + \')\').toBe(false)'),
          check.test('fare', 'fareFor() doubles the fare at peak times', 'expect(fareFor(8), \'fareFor(8)\').toBe(500)\nexpect(fareFor(12), \'fareFor(12)\').toBe(250)'),
          check.test('default', 'fareFor() accepts a different base fare', 'expect(fareFor(17, 300), \'fareFor(17, 300)\').toBe(600)\nexpect(fareFor(11, 300), \'fareFor(11, 300)\').toBe(300)'),
          check.source('arrow', 'fareFor is an arrow function with a default base', 'js', '(const|let)\\s+fareFor\\s*=\\s*\\([^)]*baseCents\\s*=\\s*250[^)]*\\)\\s*=>'),
        ],
        hints: [
          'formatFare logs the label but returns nothing, so its result is undefined. A function hands back a value only through return.',
          'return \'$\' + (cents / 100).toFixed(2). For isPeak, combine ranges: (hour >= 7 && hour <= 9) || (…). fareFor can call isPeak(hour) in a ternary.',
          'const fareFor = (hour, baseCents = 250) => isPeak(hour) ? baseCents * 2 : baseCents',
        ],
        solution: {
          html: '', css: '',
          js: `function formatFare(cents) {
  return '$' + (cents / 100).toFixed(2)
}

function isPeak(hour) {
  return (hour >= 7 && hour <= 9) || (hour >= 16 && hour <= 18)
}

const fareFor = (hour, baseCents = 250) => (isPeak(hour) ? baseCents * 2 : baseCents)

console.log(formatFare(fareFor(8)))
`,
        },
        explanation: 'Small functions that return values compose: fareFor reuses isPeak, and formatFare can format any result. Returning instead of logging is what makes a function reusable and testable.',
      }),
    ],
  },
  {
    missionId: 'city-functions-2',
    steps: [
      concept('Scope and closures', md(
        '**Scope** decides where a name is visible. `let` and `const` are block-scoped: a name declared inside `{ … }` does not exist outside it.',
        '',
        'A **closure** is a function that remembers the variables around it, even after the outer function has returned. It is how you give a function private state:',
      ), { language: 'js', code: 'function makeTicketMachine() {\n  let issued = 0             // private: nothing outside can touch it\n  return () => {\n    issued++\n    return \'T-\' + issued\n  }\n}\nconst machine = makeTicketMachine()\nmachine() // "T-1"\nmachine() // "T-2"' }),
      quiz('Scope patrol', [
        q('f2-q1', 'What happens here?', ['Logs 3', 'Logs undefined', 'ReferenceError: total is not defined', 'Logs 0'], 2,
          'total is declared with let inside the if block, so it does not exist outside it.', 'if (true) {\n  let total = 3\n}\nconsole.log(total)'),
        q('f2-q2', 'What does counter() return the second time it is called?', ['1', '2', 'undefined', 'It throws'], 1,
          'The returned function closes over count, which persists between calls.', 'function make() {\n  let count = 0\n  return () => ++count\n}\nconst counter = make()'),
        q('f2-q3', 'Why use a closure for state instead of a global variable?', ['It runs faster', 'Other code cannot change the state by accident', 'Globals are not allowed in JavaScript', 'Closures use less memory'], 1,
          'Only the functions that close over the variable can touch it, so unrelated code cannot corrupt it.'),
      ]),
      code({
        title: 'Closure counter',
        instructions: md(
          'The turnstiles share one global counter, so every station shows the same number. Rewrite `createCounter(start)` so each counter keeps its **own private** count:',
          '- `createCounter(start = 0)` returns an object with three methods: `next()` adds 1 and returns the new count, `reset()` goes back to `start` and returns it, `value()` returns the count.',
          '- Two counters never affect each other.',
          '- Remove the global `count` variable: the count lives in the closure.',
        ),
        starter: {
          html: '', css: '',
          js: `let count = 0

function createCounter(start) {
  count = start
  return {
    next: () => ++count,
    reset: () => (count = start),
    value: () => count,
  }
}

const north = createCounter(0)
const south = createCounter(100)
north.next()
console.log(north.value(), south.value())
`,
        },
        checks: [
          check.test('next', 'next() counts up from the start value', 'const c = createCounter(5)\nexpect(c.next(), \'first next()\').toBe(6)\nexpect(c.next(), \'second next()\').toBe(7)\nexpect(c.value(), \'value()\').toBe(7)'),
          check.test('independent', 'Two counters keep separate counts', 'const a = createCounter(0)\nconst b = createCounter(100)\na.next(); a.next()\nexpect(a.value(), \'a.value()\').toBe(2)\nexpect(b.value(), \'b.value()\').toBe(100)'),
          check.test('reset', 'reset() returns to the start value', 'const c = createCounter(10)\nc.next(); c.next()\nexpect(c.reset(), \'reset()\').toBe(10)\nexpect(c.value(), \'value() after reset\').toBe(10)'),
          check.test('default', 'start defaults to 0', 'expect(createCounter().next(), \'createCounter().next()\').toBe(1)'),
          check.source('no-global', 'No global count variable', 'js', '^(let|var|const)\\s+count\\b', { flags: 'm', negate: true }),
        ],
        hints: [
          'Every counter writes to the same global count, so creating south resets north. Each call of createCounter needs its own variable.',
          'Declare let count = start inside createCounter. The arrow functions returned in the object close over it. Add a default: start = 0.',
          'function createCounter(start = 0) {\n  let count = start\n  return { next: () => ++count, reset: () => (count = start), value: () => count }\n}',
        ],
        solution: {
          html: '', css: '',
          js: `function createCounter(start = 0) {
  let count = start
  return {
    next: () => ++count,
    reset: () => (count = start),
    value: () => count,
  }
}

const north = createCounter(0)
const south = createCounter(100)
north.next()
console.log(north.value(), south.value())
`,
        },
        explanation: 'Each call to createCounter creates a fresh scope with its own count. The returned methods close over it, which makes the state both private and independent: the pattern behind modules, hooks and many libraries.',
      }),
    ],
  },

  // ───────────────────────── Data District ─────────────────────────
  {
    missionId: 'city-data-1',
    steps: [
      concept('Arrays, objects and array methods', md(
        'An **array** is an ordered list (`lines[0]`, `lines.length`). An **object** groups named values (`line.name`, `line[\'status\']`). Real data is usually arrays of objects.',
        '',
        'Array methods replace most hand-written loops, and they don\'t change the original array:',
        '- `map(fn)` turns each item into something new.',
        '- `filter(fn)` keeps the items where `fn` returns true.',
        '- `find(fn)` returns the first match (or `undefined`).',
        '- `some(fn)` / `every(fn)` answer yes/no questions.',
        '',
        '**Destructuring** unpacks values: `const { name, status } = line`, `const [first, second] = list`.',
      ), { language: 'js', code: 'const lines = [\n  { id: \'neon\', name: \'Neon Line\', status: \'on-time\' },\n  { id: \'circuit\', name: \'Circuit Loop\', status: \'delayed\' },\n]\nconst names = lines.map((line) => line.name)\nconst late = lines.filter(({ status }) => status !== \'on-time\')' }),
      code({
        title: 'Data district',
        instructions: md(
          'The departures data arrived as an array of line objects. Without changing `lines`, create:',
          '- `lineNames`: an array of every line\'s `name`, using `map`.',
          '- `running`: only the lines whose status is **not** `\'suspended\'`, using `filter`.',
          '- `circuit`: the line object whose `id` is `\'circuit\'`, using `find`.',
          '- `anyDelayed`: `true` if some line is `\'delayed\'`, using `some`.',
        ),
        starter: {
          html: '', css: '',
          js: `const lines = [
  { id: 'neon', name: 'Neon Line', status: 'on-time' },
  { id: 'circuit', name: 'Circuit Loop', status: 'delayed' },
  { id: 'pulse', name: 'Pulse Express', status: 'on-time' },
  { id: 'quantum', name: 'Quantum Spur', status: 'suspended' },
]

// TODO: lineNames, running, circuit, anyDelayed
`,
        },
        checks: [
          check.test('names', 'lineNames lists every name', 'expect(lineNames, \'lineNames\').toEqual([\'Neon Line\', \'Circuit Loop\', \'Pulse Express\', \'Quantum Spur\'])'),
          check.test('running', 'running leaves out suspended lines', 'expect(running.map((l) => l.id), \'ids in running\').toEqual([\'neon\', \'circuit\', \'pulse\'])'),
          check.test('find', 'circuit is the Circuit Loop object', 'expect(circuit, \'circuit\').toBe(lines[1])'),
          check.test('some', 'anyDelayed is true', 'expect(anyDelayed, \'anyDelayed\').toBe(true)'),
          check.test('intact', 'lines is unchanged', 'expect(lines.length, \'lines.length\').toBe(4)\nexpect(lines[3].status, \'lines[3].status\').toBe(\'suspended\')'),
          check.source('methods', 'Uses map, filter, find and some', 'js', '(?=[\\s\\S]*\\.map\\()(?=[\\s\\S]*\\.filter\\()(?=[\\s\\S]*\\.find\\()(?=[\\s\\S]*\\.some\\()'),
        ],
        hints: [
          'Each method takes a function that receives one line. map returns what you return; filter, find and some use your function\'s true/false answer.',
          'lines.map((line) => line.name). For filter, compare line.status !== \'suspended\'. find and some work the same way with different conditions.',
          'const lineNames = lines.map((line) => line.name)\nconst running = lines.filter((line) => line.status !== \'suspended\')\nconst circuit = lines.find((line) => line.id === \'circuit\')\nconst anyDelayed = lines.some((line) => line.status === \'delayed\')',
        ],
        solution: {
          html: '', css: '',
          js: `const lines = [
  { id: 'neon', name: 'Neon Line', status: 'on-time' },
  { id: 'circuit', name: 'Circuit Loop', status: 'delayed' },
  { id: 'pulse', name: 'Pulse Express', status: 'on-time' },
  { id: 'quantum', name: 'Quantum Spur', status: 'suspended' },
]

const lineNames = lines.map((line) => line.name)
const running = lines.filter(({ status }) => status !== 'suspended')
const circuit = lines.find(({ id }) => id === 'circuit')
const anyDelayed = lines.some(({ status }) => status === 'delayed')

console.log(lineNames, running.length, circuit.name, anyDelayed)
`,
        },
        explanation: 'map, filter, find and some each say what you want instead of how to loop, and none of them mutates the source array, so the original data stays trustworthy.',
      }),
    ],
  },
  {
    missionId: 'city-data-2',
    steps: [
      concept('reduce, sorting and spread', md(
        '- `reduce((acc, item) => …, start)` folds an array into one value: a total, a count per key, a lookup object.',
        '- `sort` **mutates** the array it is called on. Copy first: `[...list].sort(…)` (or `list.toSorted(…)` in new browsers). Numbers need a compare function: `(a, b) => a - b`.',
        '- Spread copies and merges: `[...a, ...b]`, `{ ...obj, status: \'ok\' }`.',
      ), { language: 'js', code: 'const trips = [{ line: \'neon\', riders: 40 }, { line: \'pulse\', riders: 25 }]\nconst total = trips.reduce((sum, t) => sum + t.riders, 0) // 65\nconst busiest = [...trips].sort((a, b) => b.riders - a.riders)[0]' }),
      code({
        title: 'Ridership report',
        instructions: md(
          'City Hall wants a ridership report. Write `summarize(trips)`, which takes an array of `{ line, riders }` objects and returns:',
          '- `total`: all riders added up (with `reduce`).',
          '- `byLine`: an object of riders per line, e.g. `{ neon: 70, pulse: 25 }`.',
          '- `ranking`: the line ids sorted from most to fewest riders.',
          '',
          'It must **not** change the `trips` array it was given, and an empty array gives `{ total: 0, byLine: {}, ranking: [] }`.',
        ),
        starter: {
          html: '', css: '',
          js: `function summarize(trips) {
  let total = 0
  const byLine = {}
  for (const trip of trips) {
    total = trip.riders
    byLine[trip.line] = trip.riders
  }
  const ranking = trips.sort((a, b) => a.riders - b.riders).map((t) => t.line)
  return { total, byLine, ranking }
}

const today = [
  { line: 'neon', riders: 40 },
  { line: 'pulse', riders: 25 },
  { line: 'neon', riders: 30 },
  { line: 'ember', riders: 60 },
]
console.log(summarize(today))
`,
        },
        checks: [
          check.test('total', 'total adds up every trip', 'const r = summarize([{ line: \'neon\', riders: 40 }, { line: \'pulse\', riders: 25 }, { line: \'neon\', riders: 30 }])\nexpect(r.total, \'total\').toBe(95)'),
          check.test('by-line', 'byLine adds riders per line', 'const r = summarize([{ line: \'neon\', riders: 40 }, { line: \'pulse\', riders: 25 }, { line: \'neon\', riders: 30 }])\nexpect(r.byLine, \'byLine\').toEqual({ neon: 70, pulse: 25 })'),
          check.test('ranking', 'ranking lists lines from busiest to quietest', 'const r = summarize([{ line: \'neon\', riders: 40 }, { line: \'pulse\', riders: 25 }, { line: \'neon\', riders: 30 }, { line: \'ember\', riders: 60 }])\nexpect(r.ranking, \'ranking\').toEqual([\'neon\', \'ember\', \'pulse\'])'),
          check.test('pure', 'The trips array is not changed', 'const trips = [{ line: \'a\', riders: 5 }, { line: \'b\', riders: 9 }, { line: \'c\', riders: 1 }]\nsummarize(trips)\nexpect(trips.map((t) => t.line), \'trips order after summarize\').toEqual([\'a\', \'b\', \'c\'])'),
          check.test('empty', 'An empty day gives an empty report', 'expect(summarize([]), \'summarize([])\').toEqual({ total: 0, byLine: {}, ranking: [] })'),
          check.source('reduce', 'Uses reduce', 'js', '\\.reduce\\('),
        ],
        hints: [
          'Three bugs: total is overwritten instead of added to, byLine replaces earlier trips of the same line, and sort reorders the caller\'s array (ascending, per trip rather than per line).',
          'Total: trips.reduce((sum, t) => sum + t.riders, 0). byLine: (byLine[t.line] ?? 0) + t.riders. Rank from Object.entries(byLine), sorted with (a, b) => b[1] - a[1].',
          'const ranking = Object.entries(byLine)\n  .sort((a, b) => b[1] - a[1])\n  .map(([line]) => line)',
        ],
        solution: {
          html: '', css: '',
          js: `function summarize(trips) {
  const total = trips.reduce((sum, trip) => sum + trip.riders, 0)
  const byLine = trips.reduce((acc, { line, riders }) => ({ ...acc, [line]: (acc[line] ?? 0) + riders }), {})
  const ranking = Object.entries(byLine)
    .sort((a, b) => b[1] - a[1])
    .map(([line]) => line)
  return { total, byLine, ranking }
}

const today = [
  { line: 'neon', riders: 40 },
  { line: 'pulse', riders: 25 },
  { line: 'neon', riders: 30 },
  { line: 'ember', riders: 60 },
]
console.log(summarize(today))
`,
        },
        explanation: 'reduce turns many records into one summary, Object.entries turns an object back into sortable pairs, and sorting a copy keeps the function pure: calling it twice gives the same answer and never surprises the caller.',
      }),
    ],
  },
]
