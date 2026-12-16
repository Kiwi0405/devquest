import type { MissionContent } from '../content'
import { check, code, concept, md, q, quiz } from '../builders'

/** JavaScript City, chapters 1–2: Syntax Streets and Logic Junction. All console-only (no HTML). */
export const CITY_SYNTAX_LOGIC: MissionContent[] = [
  // ───────────────────────── Syntax Streets ─────────────────────────
  {
    missionId: 'city-syntax-1',
    steps: [
      concept('Values and variables', md(
        'JavaScript programs work with **values**: numbers (`42`, `3.5`), strings (`\'Neon\'`), booleans (`true`/`false`), plus `null` and `undefined`.',
        '',
        'A **variable** is a name for a value:',
        '- `const` for a name that is never reassigned (use it by default).',
        '- `let` for a name whose value changes later.',
        '- Avoid the old `var`: it ignores block scope.',
        '',
        '`typeof value` tells you a value\'s type, and `console.log(...)` prints to the console, your window into what the code is doing.',
        'Template literals (backticks) drop values into text: `` `Hello, ${name}!` ``.',
      ), { language: 'js', code: 'const city = \'Neon Haven\'\nlet visitors = 10\nvisitors = visitors + 5\n\nconsole.log(typeof city)          // "string"\nconsole.log(`${city}: ${visitors}`) // "Neon Haven: 15"' }),
      quiz('Variable check', [
        q('s1-q1', 'Which declaration should you reach for first?', ['var', 'let', 'const', 'global'], 2,
          'const by default: it says the name will not be reassigned. Switch to let only when it must change.'),
        q('s1-q2', 'What does this print?', ['"number"', '"string"', '"42"', 'NaN'], 1,
          'Quotes make a string, even when the characters are digits.', 'console.log(typeof \'42\')'),
      ]),
      code({
        title: 'Boot the terminal',
        instructions: md(
          'The city terminal needs its basic settings. In `script.js`:',
          '- Declare a **constant** `cityName` holding the string `\'Neon Haven\'`.',
          '- Declare `population` with `let`, holding the number `4200000`.',
          '- Declare `isOnline` holding the boolean `true`.',
          '- Log the message `Neon Haven is online` using a **template literal** with `cityName` inside it.',
          '',
          'Press **Run** (or Ctrl+Enter) and watch the console.',
        ),
        starter: { html: '', css: '', js: '// Terminal settings\n\n' },
        checks: [
          check.test('name', 'cityName is the string \'Neon Haven\'', 'expect(cityName, \'cityName\').toBe(\'Neon Haven\')'),
          check.test('population', 'population is the number 4200000', 'expect(typeof population, \'typeof population\').toBe(\'number\')\nexpect(population, \'population\').toBe(4200000)'),
          check.test('online', 'isOnline is the boolean true', 'expect(isOnline, \'isOnline\').toBe(true)'),
          check.source('const', 'cityName is declared with const', 'js', '\\bconst\\s+cityName\\b'),
          check.source('template', 'The message uses a template literal', 'js', '`[^`]*\\$\\{\\s*cityName\\s*\\}'),
          check.test('log', 'The console shows "Neon Haven is online"', 'expect(logs(), \'console output\').toContain(\'Neon Haven is online\')'),
        ],
        hints: [
          'Each setting is one declaration: a keyword (const or let), a name, = and a value. Strings need quotes; numbers and booleans don\'t.',
          'A template literal uses backticks, and ${…} inserts a value: `${cityName} is online`. Pass it to console.log.',
          'const cityName = \'Neon Haven\'\nlet population = 4200000\nconst isOnline = true\nconsole.log(`${cityName} is online`)',
        ],
        solution: { html: '', css: '', js: '// Terminal settings\nconst cityName = \'Neon Haven\'\nlet population = 4200000\nconst isOnline = true\n\nconsole.log(`${cityName} is online`)\n' },
        explanation: 'Every program starts with values and names for them. const signals "this stays put", let signals "this will change", and template literals keep messages readable instead of chaining + signs.',
      }),
    ],
  },
  {
    missionId: 'city-syntax-2',
    steps: [
      concept('Operators and type coercion', md(
        'Arithmetic: `+ - * / %` (remainder) and `**` (power). Comparison: `< > <= >=`.',
        '',
        'JavaScript **coerces** types when an operator gets mixed values:',
        '- `\'5\' + 1` is `\'51\'`: `+` with a string joins text.',
        '- `\'5\' - 1` is `4`: `-` only works on numbers, so the string is converted.',
        '- `==` converts before comparing (`0 == \'\'` is `true`!). `===` compares value **and** type, so always prefer `===` and `!==`.',
        '',
        '**Falsy** values act like `false` in a condition: `false`, `0`, `\'\'`, `null`, `undefined`, `NaN`. Everything else is truthy, including `\'0\'` and `[]`.',
      )),
      quiz('Coercion crossing', [
        q('s2-q1', 'What does this evaluate to?', ['8', '"53"', '"8"', 'NaN'], 1, '+ with a string operand joins text: "5" + "3".', '\'5\' + 3'),
        q('s2-q2', 'What does this evaluate to?', ['"10"', '"55"', '0', 'NaN'], 2, '- converts both strings to numbers: 5 - 5 is 0.', '\'5\' - \'5\''),
        q('s2-q3', 'Which comparison is false?', ['1 == \'1\'', '0 == false', '1 === \'1\'', 'null == undefined'], 2,
          '=== never converts types, so the number 1 and the string "1" are different.'),
        q('s2-q4', 'Which value is truthy?', ['0', '\'\'', '\'0\'', 'NaN'], 2, 'Any non-empty string is truthy, even "0".'),
        q('s2-q5', 'What is 17 % 5?', ['3', '2', '3.4', '12'], 1, '% is the remainder: 17 = 3 × 5 + 2.'),
      ]),
    ],
  },
  {
    missionId: 'city-syntax-3',
    steps: [
      concept('Calculating with variables', md(
        'Real programs chain small calculations, each with a clear name.',
        '- Read numbers from text with `Number(\'2.5\')`. It gives `NaN` (not a number) when the text is not numeric.',
        '- Money is safest in whole **cents**, then formatted at the end: floating point makes `0.1 + 0.2` equal `0.30000000000000004`.',
        '- `Math.round`, `Math.floor`, `Math.min` and `Math.max` cover most rounding and clamping.',
        '- `value.toFixed(2)` turns a number into a string with 2 decimals.',
      ), { language: 'js', code: 'const priceCents = Number(\'250\')\nconst total = priceCents * 3          // 750\nconsole.log((total / 100).toFixed(2)) // "7.50"' }),
      code({
        title: 'Fare calculator',
        instructions: md(
          'The transit gates charge the wrong fares. Fix the calculation in `script.js`:',
          '- `fareCents` comes in as **text** from the gate reader. Convert it to a number.',
          '- `subtotalCents` is the fare times `trips`.',
          '- Riders with 10 or more trips get **20% off**: `discountCents` is 20% of the subtotal for them, otherwise 0. Round it with `Math.round`.',
          '- `totalCents` is the subtotal minus the discount, and `totalLabel` shows it in dollars with two decimals, like `$20.00`.',
        ),
        starter: {
          html: '', css: '',
          js: `const fareText = '250' // from the gate reader
const trips = 10

const fareCents = fareText
const subtotalCents = fareCents * trips
const discountCents = 0
const totalCents = subtotalCents - discountCents
const totalLabel = '$' + totalCents

console.log(totalLabel)
`,
        },
        checks: [
          check.test('fare', 'fareCents is the number 250', 'expect(fareCents, \'fareCents\').toBe(250)'),
          check.test('subtotal', 'subtotalCents is 2500', 'expect(subtotalCents, \'subtotalCents\').toBe(2500)'),
          check.test('discount', 'Ten trips earn a 20% discount (500 cents)', 'expect(discountCents, \'discountCents\').toBe(500)'),
          check.test('total', 'totalCents is 2000', 'expect(totalCents, \'totalCents\').toBe(2000)'),
          check.test('label', 'totalLabel is "$20.00"', 'expect(totalLabel, \'totalLabel\').toBe(\'$20.00\')'),
          check.source('condition', 'The discount depends on the number of trips', 'js', 'trips\\s*>=?\\s*(10|9)\\b'),
        ],
        hints: [
          'fareText is a string, so fareCents is still a string. Multiplying happens to coerce it, but the value of fareCents itself is wrong. The label also prints cents, not dollars.',
          'Use Number(fareText). The ternary operator picks a value: condition ? valueIfTrue : valueIfFalse. Divide by 100 and call .toFixed(2) for the label.',
          'const fareCents = Number(fareText)\nconst discountCents = trips >= 10 ? Math.round(subtotalCents * 0.2) : 0\nconst totalLabel = \'$\' + (totalCents / 100).toFixed(2)',
        ],
        solution: {
          html: '', css: '',
          js: `const fareText = '250' // from the gate reader
const trips = 10

const fareCents = Number(fareText)
const subtotalCents = fareCents * trips
const discountCents = trips >= 10 ? Math.round(subtotalCents * 0.2) : 0
const totalCents = subtotalCents - discountCents
const totalLabel = '$' + (totalCents / 100).toFixed(2)

console.log(totalLabel)
`,
        },
        explanation: 'Converting input explicitly (Number) avoids accidental coercion bugs, whole cents avoid floating-point rounding, and formatting happens once, at the edge, for display.',
      }),
    ],
  },

  // ───────────────────────── Logic Junction ─────────────────────────
  {
    missionId: 'city-logic-1',
    steps: [
      concept('Making decisions', md(
        '`if (condition) { … } else if (other) { … } else { … }` runs the first branch whose condition is truthy.',
        '- Combine conditions with `&&` (and), `||` (or) and `!` (not).',
        '- `switch (value) { case \'a\': … break }` compares one value against many cases with `===`.',
        '- Inside a function, `return` hands back a value and stops the function, so an early return can replace an `else`.',
        '',
        'The starter wraps the logic in a **function** so DevQuest can test many inputs. Function Factory covers functions in depth; for now, write the body.',
      ), { language: 'js', code: 'function badge(xp) {\n  if (xp >= 1000) return \'gold\'\n  if (xp >= 500) return \'silver\'\n  return \'bronze\'\n}' }),
      code({
        title: 'Signal switch',
        instructions: md(
          'Program the traffic signal. Complete `signalFor(status, emergency)` so it returns:',
          '- `\'red\'` whenever `emergency` is `true`, whatever the status.',
          '- `\'green\'` for status `\'clear\'`.',
          '- `\'amber\'` for status `\'busy\'`.',
          '- `\'red\'` for status `\'blocked\'`.',
          '- `\'flashing\'` for anything else (an unknown status).',
        ),
        starter: {
          html: '', css: '',
          js: `function signalFor(status, emergency) {
  // TODO: return 'green', 'amber', 'red' or 'flashing'
}

console.log(signalFor('clear', false))
`,
        },
        checks: [
          check.test('clear', '\'clear\' → green', 'expect(signalFor(\'clear\', false), "signalFor(\'clear\', false)").toBe(\'green\')'),
          check.test('busy', '\'busy\' → amber', 'expect(signalFor(\'busy\', false), "signalFor(\'busy\', false)").toBe(\'amber\')'),
          check.test('blocked', '\'blocked\' → red', 'expect(signalFor(\'blocked\', false), "signalFor(\'blocked\', false)").toBe(\'red\')'),
          check.test('emergency', 'An emergency always shows red', 'expect(signalFor(\'clear\', true), "signalFor(\'clear\', true)").toBe(\'red\')\nexpect(signalFor(\'busy\', true), "signalFor(\'busy\', true)").toBe(\'red\')'),
          check.test('unknown', 'An unknown status flashes', 'expect(signalFor(\'glitch\', false), "signalFor(\'glitch\', false)").toBe(\'flashing\')\nexpect(signalFor(undefined, false), "signalFor(undefined, false)").toBe(\'flashing\')'),
        ],
        hints: [
          'Order matters: check the emergency first, because it overrides every status.',
          'if (emergency) return \'red\'. Then compare status with === (or use a switch) and return the matching colour. The last line, return \'flashing\', catches everything else.',
          'function signalFor(status, emergency) {\n  if (emergency) return \'red\'\n  if (status === \'clear\') return \'green\'\n  if (status === \'busy\') return \'amber\'\n  if (status === \'blocked\') return \'red\'\n  return \'flashing\'\n}',
        ],
        solution: {
          html: '', css: '',
          js: `function signalFor(status, emergency) {
  if (emergency) return 'red'
  switch (status) {
    case 'clear': return 'green'
    case 'busy': return 'amber'
    case 'blocked': return 'red'
    default: return 'flashing'
  }
}

console.log(signalFor('clear', false))
`,
        },
        explanation: 'Put overriding conditions first and let a final default handle everything unexpected. A safe fallback (flashing) beats returning undefined for input you didn\'t plan for.',
      }),
    ],
  },
  {
    missionId: 'city-logic-2',
    steps: [
      concept('Loops', md(
        'Loops repeat work:',
        '- `for (let i = 0; i < n; i++) { … }` counts.',
        '- `for (const item of list) { … }` visits each item of an array.',
        '- `while (condition) { … }` repeats until the condition is false, so something inside **must** change it.',
        '',
        'Two classic bugs: the **infinite loop** (the condition never becomes false) and the **off-by-one** (`<=` where you meant `<`, or starting at 1 instead of 0).',
        'DevQuest stops a loop that runs longer than 2 seconds and shows the line, so you can experiment safely.',
      ), { language: 'js', code: 'const stations = [\'Arcade\', \'Holo Plaza\', \'Glow Market\']\nfor (let i = 0; i < stations.length; i++) {\n  console.log(i + 1, stations[i])\n}' }),
      code({
        title: 'Endless loop alarm',
        instructions: md(
          'The station announcer is stuck, and the city\'s countdown freezes. Fix both functions:',
          '- `announce(stations)` should return an array of messages like `\'Next stop: Arcade\'`, one per station, in order, with **no** `undefined` stops.',
          '- `countdown(from)` should return the numbers from `from` down to `1`, e.g. `countdown(3)` → `[3, 2, 1]`. Right now it never ends.',
          '',
          'Run it first to see what the loop guard reports.',
        ),
        starter: {
          html: '', css: '',
          js: `function announce(stations) {
  const messages = []
  for (let i = 0; i <= stations.length; i++) {
    messages.push('Next stop: ' + stations[i])
  }
  return messages
}

function countdown(from) {
  const numbers = []
  let n = from
  while (n > 0) {
    numbers.push(n)
  }
  return numbers
}

console.log(announce(['Arcade', 'Holo Plaza']))
console.log(countdown(3))
`,
        },
        checks: [
          check.test('announce', 'announce() returns one message per station', 'expect(announce([\'Arcade\', \'Holo Plaza\']), "announce([\'Arcade\', \'Holo Plaza\'])").toEqual([\'Next stop: Arcade\', \'Next stop: Holo Plaza\'])'),
          check.test('announce-empty', 'announce([]) returns an empty array', 'expect(announce([]), \'announce([])\').toEqual([])'),
          check.test('countdown', 'countdown(3) returns [3, 2, 1]', 'expect(countdown(3), \'countdown(3)\').toEqual([3, 2, 1])'),
          check.test('countdown-zero', 'countdown(0) returns an empty array', 'expect(countdown(0), \'countdown(0)\').toEqual([])'),
        ],
        hints: [
          'Arrays are indexed from 0 to length - 1, so a loop that runs while i <= length reads one item too many. The while loop never changes n, so its condition stays true.',
          'Use i < stations.length. Inside the while loop, decrease n (n-- or n = n - 1) after pushing it.',
          'for (let i = 0; i < stations.length; i++) { … }\n\nwhile (n > 0) {\n  numbers.push(n)\n  n--\n}',
        ],
        solution: {
          html: '', css: '',
          js: `function announce(stations) {
  const messages = []
  for (const station of stations) {
    messages.push('Next stop: ' + station)
  }
  return messages
}

function countdown(from) {
  const numbers = []
  let n = from
  while (n > 0) {
    numbers.push(n)
    n--
  }
  return numbers
}

console.log(announce(['Arcade', 'Holo Plaza']))
console.log(countdown(3))
`,
        },
        explanation: 'for…of removes index bookkeeping entirely, which removes the off-by-one. For a while loop, find the line that moves it towards its exit before you run it.',
      }),
    ],
  },
]
