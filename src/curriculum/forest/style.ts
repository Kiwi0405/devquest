import type { MissionContent } from '../content'
import { check, code, concept, md, page, q, quiz } from '../builders'

/** Foundation Forest, chapters 4–5: Style Canopy and Box Hollow. */
export const FOREST_STYLE: MissionContent[] = [
  // ───────────────────────── Style Canopy ─────────────────────────
  {
    missionId: 'forest-style-1',
    steps: [
      concept('CSS: rules, selectors, declarations', md(
        'CSS (Cascading Style Sheets) describes how HTML looks. A **rule** is a **selector** plus **declarations**:',
        '- `h1 { color: #a3ff66; }` reads as: select every h1 and set its colour.',
        '- Put styles in a separate file and link it in the `<head>`: `<link rel="stylesheet" href="styles.css">`. One stylesheet can style every page of a site.',
        '',
        'In DevQuest, the **CSS tab is the file `styles.css`**. Its styles only apply once your HTML links it.',
      ), { language: 'css', code: 'body {\n  background-color: #0f2418;\n  color: #e6ffe0;\n  font-family: Inter, system-ui, sans-serif;\n}\n\nh1 {\n  font-size: 2.5rem;\n}' }),
      concept('Colour, units and inheritance', md(
        '- **Colours:** hex `#a3ff66`, `rgb(163 255 102)`, `hsl(95 100% 70%)`.',
        '- **Units:** `px` is fixed; `rem` is relative to the root font size (great for type and spacing); `%` is relative to the parent; `ch` is about the width of one character.',
        '- **Font stacks:** list fonts in order and end with a generic family (`serif`, `sans-serif`, `monospace`) in case none are installed.',
        '- **Inheritance:** text properties like `color`, `font-family` and `line-height` pass from parent to children. Set them once on `body`.',
        '- **Line height:** around `1.5` makes paragraphs much easier to read.',
      )),
      code({
        title: 'Paint the canopy',
        instructions: md(
          'The canopy page is grey and cramped. Bring it to life:',
          '- **Link** `styles.css` in the head.',
          '- Give `body` a background colour and a readable text colour (contrast of at least 4.5:1).',
          '- Give the `h1` a font stack that ends with a generic family.',
          '- Give paragraphs a comfortable `line-height`.',
        ),
        starter: {
          html: page('The Canopy', `  <main>
    <h1>The Canopy</h1>
    <p>High above the forest floor, the canopy filters starlight into soft green beams.</p>
    <p>Rangers say the leaves remember every traveller who passes beneath them.</p>
  </main>`),
          css: '/* styles.css: the canopy is grey. Add colour, type and breathing room. */\nbody {\n  margin: 0;\n  padding: 24px;\n}\n',
        },
        checks: [
          check.source('link', 'styles.css is linked with <link rel="stylesheet">', 'html', '<link\\b(?=[^>]*\\brel=["\']?stylesheet)(?=[^>]*\\bhref=["\']?styles\\.css)[^>]*>', { flags: 'i' }),
          check.style('bg', 'The body has a background colour', 'body', 'background-color', '^rgba\\(0, 0, 0, 0\\)$', { negate: true }),
          check.contrast('contrast', 'Paragraph text has a contrast of at least 4.5:1', 'p', 4.5),
          check.style('font', 'The h1 font stack ends with a generic family', 'h1', 'font-family', '(^|,\\s*)(serif|sans-serif|monospace|system-ui|cursive|fantasy)$'),
          check.style('line-height', 'Paragraphs have a line-height', 'p', 'line-height', '^normal$', { negate: true }),
        ],
        hints: [
          'Nothing in the CSS tab applies until the HTML links the stylesheet.',
          'Add <link rel="stylesheet" href="styles.css"> inside <head>. Then set background-color and color on body.',
          'body { background-color: #0f2418; color: #e6ffe0; }  h1 { font-family: Georgia, serif; }  p { line-height: 1.6; }',
        ],
        solution: {
          html: page('The Canopy', `  <main>
    <h1>The Canopy</h1>
    <p>High above the forest floor, the canopy filters starlight into soft green beams.</p>
    <p>Rangers say the leaves remember every traveller who passes beneath them.</p>
  </main>`, { css: true }),
          css: `body {
  margin: 0;
  padding: 24px;
  background-color: #0f2418;
  color: #e6ffe0;
  font-family: Inter, system-ui, sans-serif;
}

h1 {
  font-family: Georgia, "Times New Roman", serif;
  font-size: 2.5rem;
  color: #a3ff66;
}

p {
  line-height: 1.6;
  max-width: 60ch;
}
`,
        },
        explanation: 'Linking keeps style out of your HTML, so one file can style a whole site. Colour and font set on body flow down to every child through inheritance, and a 1.5–1.7 line-height with a ~60ch line length makes text comfortable to read.',
      }),
    ],
  },
  {
    missionId: 'forest-style-2',
    steps: [
      concept('The cascade and specificity', md(
        'When several rules set the same property on an element, the browser picks one:',
        '- **Importance:** declarations marked `!important` win over normal ones. Avoid it; it makes styles hard to override later.',
        '- **Specificity:** the more specific selector wins. Count it as three numbers (IDs, classes, elements):',
        '  - `p` → (0, 0, 1)',
        '  - `.note` → (0, 1, 0)',
        '  - `#intro` → (1, 0, 0)',
        '  - `nav .link:hover` → (0, 2, 1) since pseudo-classes count as classes.',
        '- **Order:** if specificity is equal, the rule that comes **last** wins.',
        '',
        'Inline `style=""` attributes beat any selector, which is another reason to keep styles in CSS files.',
      )),
      quiz('Specificity duel', [
        q('s2-q1', 'Which colour does the paragraph get?', ['red', 'green', 'blue', 'black'], 1,
          '.leaf (0,1,0) beats p (0,0,1), whatever the order.', '<p class="leaf">Leaf</p>\n\np { color: red; }\n.leaf { color: green; }\np { color: blue; }'),
        q('s2-q2', 'What is the specificity of `#canopy .leaf a`?', ['(1, 1, 1)', '(0, 2, 1)', '(1, 0, 2)', '(2, 1, 0)'], 0,
          'One ID, one class, one element: (1, 1, 1).'),
        q('s2-q3', 'Two rules have equal specificity. Which wins?', ['The first one', 'The last one', 'Neither: the property is ignored', 'The shorter one'], 1,
          'With equal importance and specificity, source order decides: the later rule wins.'),
        q('s2-q4', 'Which selector is MORE specific?', ['ul li a', '.menu a', 'They are equal', 'It depends on order'], 1,
          '.menu a is (0,1,1); ul li a is (0,0,3). One class beats any number of elements.'),
        q('s2-q5', 'Why avoid `!important`?', ['It is not valid CSS', 'It only works in some browsers', 'It breaks the normal cascade, so later fixes need even more !important', 'It slows the page down a lot'], 2,
          '!important escalates conflicts. Fix specificity with better selectors instead.'),
      ]),
    ],
  },
  {
    missionId: 'forest-style-3',
    steps: [
      concept('Debugging styles that will not apply', md(
        'When a style "does not work", it is usually being **overridden**. Open your browser DevTools (right-click → Inspect):',
        '- The **Styles** panel lists every rule that matches, with overridden declarations struck through.',
        '- The **Computed** panel shows the final value and which rule set it.',
        '',
        'Then fix the cause: lower the specificity of the rule that is too strong, or write a selector that is specific enough. Don\'t reach for `!important`.',
      )),
      code({
        title: 'Debug: the stubborn style',
        instructions: md(
          'The trail links should glow green (`#a3ff66`) but stay grey. Find the rule that wins and fix the conflict **without** `!important`.',
        ),
        starter: {
          html: page('Trail Markers', `  <nav id="trail-nav" class="trail" aria-label="Trails">
    <a class="trail-link" href="#grove">Grove</a>
    <a class="trail-link" href="#falls">Falls</a>
    <a class="trail-link" href="#ridge">Ridge</a>
  </nav>
  <main>
    <h1>Trail Markers</h1>
    <p>Follow the green lights.</p>
  </main>`, { css: true }),
          css: `body {
  background: #0b1410;
  color: #e6ffe0;
  font-family: system-ui, sans-serif;
  padding: 24px;
}

#trail-nav a {
  color: #6b7280;
  margin-right: 16px;
}

/* Why doesn't this apply? */
.trail-link {
  color: #a3ff66;
}
`,
        },
        checks: [
          check.style('green', 'Trail links are green (#a3ff66)', '.trail-link', 'color', '^rgb\\(163, 255, 102\\)$'),
          check.source('no-important', 'No !important', 'css', '!\\s*important', { flags: 'i', negate: true }),
          check.source('link', 'The stylesheet stays linked', 'html', 'href=["\']?styles\\.css', { flags: 'i' }),
        ],
        hints: [
          'Compare the specificity of #trail-nav a and .trail-link.',
          '#trail-nav a is (1,0,1); .trail-link is (0,1,0). The ID rule wins. Either make the grey rule weaker or the green rule stronger.',
          'One clean fix: change the first rule to .trail a { … } so the more specific .trail-link rule wins, or write #trail-nav .trail-link { color: #a3ff66; }.',
        ],
        solution: {
          html: page('Trail Markers', `  <nav id="trail-nav" class="trail" aria-label="Trails">
    <a class="trail-link" href="#grove">Grove</a>
    <a class="trail-link" href="#falls">Falls</a>
    <a class="trail-link" href="#ridge">Ridge</a>
  </nav>
  <main>
    <h1>Trail Markers</h1>
    <p>Follow the green lights.</p>
  </main>`, { css: true }),
          css: `body {
  background: #0b1410;
  color: #e6ffe0;
  font-family: system-ui, sans-serif;
  padding: 24px;
}

/* Low specificity for defaults, so components can override them. */
.trail a {
  color: #6b7280;
  margin-right: 16px;
}

.trail .trail-link {
  color: #a3ff66;
}
`,
        },
        explanation: 'ID selectors are very strong, so a single ID in a "default" rule beats every class-based rule after it. Keeping selectors low and flat (mostly single classes) makes styles predictable and easy to override.',
      }),
    ],
  },

  // ───────────────────────── Box Hollow ─────────────────────────
  {
    missionId: 'forest-box-1',
    steps: [
      concept('Every element is a box', md(
        'Each element is a rectangle made of four layers, from the inside out:',
        '- **content**: the text or image,',
        '- **padding**: space inside the border,',
        '- **border**: the edge,',
        '- **margin**: space outside, pushing other boxes away.',
        '',
        'By default (`box-sizing: content-box`), `width` sets only the **content**. Padding and border are added on top, so `width: 300px; padding: 20px; border: 4px` renders **348px** wide.',
        '',
        'With `box-sizing: border-box`, `width` includes padding and border. Most projects set it on everything:',
      ), { language: 'css', code: '*, *::before, *::after {\n  box-sizing: border-box;\n}' }),
      quiz('Measure it', [
        q('b1-q1', 'With the default content-box, how wide is this box on screen?', ['200px', '220px', '230px', '250px'], 2,
          '200 content + 10 + 10 padding + 5 + 5 border = 230px. Margin is outside the box.', '.box {\n  width: 200px;\n  padding: 10px;\n  border: 5px solid;\n  margin: 20px;\n}'),
        q('b1-q2', 'Same box with box-sizing: border-box. How wide now?', ['200px', '230px', '170px', '250px'], 0,
          'border-box makes width include padding and border, so the box is exactly 200px. The content shrinks to 170px.'),
      ]),
      code({
        title: 'Measure the hollow',
        instructions: md(
          'Each room in the hollow must be **exactly 300px wide** on screen, border included, but it keeps overflowing to 348px. Fix it **without** changing the width, padding or border values: use `box-sizing`.',
        ),
        starter: {
          html: page('The Hollow', `  <main>
    <h1>The Hollow</h1>
    <div class="room">Lantern room</div>
    <div class="room">Map room</div>
  </main>`, { css: true }),
          css: `body {
  background: #0b1410;
  color: #e6ffe0;
  font-family: system-ui, sans-serif;
}

.room {
  width: 300px;
  padding: 20px;
  border: 4px solid #a3ff66;
  margin: 16px 0;
}
`,
        },
        checks: [
          check.size('width', 'Each .room is 300px wide on screen', '.room', 'width', 300, 0.5),
          check.source('box-sizing', 'Uses box-sizing: border-box', 'css', 'box-sizing\\s*:\\s*border-box', { flags: 'i' }),
          check.style('padding', 'Padding is still 20px', '.room', 'padding-left', '^20px$'),
          check.style('border', 'Border is still 4px', '.room', 'border-left-width', '^4px$'),
        ],
        hints: [
          'The content is 300px, then padding and border are added on top: 300 + 40 + 8 = 348.',
          'Switch the box model so width includes padding and border.',
          '*, *::before, *::after { box-sizing: border-box; }',
        ],
        solution: {
          html: page('The Hollow', `  <main>
    <h1>The Hollow</h1>
    <div class="room">Lantern room</div>
    <div class="room">Map room</div>
  </main>`, { css: true }),
          css: `*, *::before, *::after {
  box-sizing: border-box;
}

body {
  background: #0b1410;
  color: #e6ffe0;
  font-family: system-ui, sans-serif;
}

.room {
  width: 300px;
  padding: 20px;
  border: 4px solid #a3ff66;
  margin: 16px 0;
}
`,
        },
        explanation: 'With border-box, the width you write is the width you get, which makes layouts much easier to reason about. That is why nearly every modern stylesheet starts with this reset.',
      }),
    ],
  },
  {
    missionId: 'forest-box-2',
    steps: [
      concept('Positioning', md(
        '- `static` (default): normal flow.',
        '- `relative`: stays in flow, but becomes the **reference box** for absolutely positioned children.',
        '- `absolute`: taken out of flow and placed with `top/right/bottom/left` relative to the nearest positioned ancestor.',
        '- `fixed`: placed relative to the viewport; stays put when scrolling.',
        '- `sticky`: scrolls normally until it reaches an offset (like `top: 0`), then sticks.',
        '',
        '`z-index` controls stacking order for positioned elements: higher numbers sit on top.',
      ), { language: 'css', code: '.card { position: relative; }\n.badge { position: absolute; top: 8px; right: 8px; }' }),
      code({
        title: 'Hang the lanterns',
        instructions: md(
          'Position each lantern exactly:',
          '- The `header` **sticks** to the top (`top: 0`) while scrolling.',
          '- Each `.card` is the reference box for its `.badge`, which sits **absolutely** in the top-right corner.',
          '- The `.dialog` is **fixed** in the centre of the viewport and stacks above everything (`z-index`).',
        ),
        starter: {
          html: page('Lantern Post', `  <header class="site-header"><h1>Lantern Post</h1></header>
  <main>
    <article class="card"><span class="badge">New</span><h2>Ember lantern</h2><p>Burns for a week on one drop of oil.</p></article>
    <article class="card"><span class="badge">Rare</span><h2>Moon lantern</h2><p>Only glows when the moon is up.</p></article>
    <article class="card"><span class="badge">Sold out</span><h2>Spark lantern</h2><p>Flickers in Morse code.</p></article>
  </main>
  <div class="dialog" role="dialog" aria-label="Trail notice"><p>The night market opens at dusk.</p></div>`, { css: true }),
          css: `*, *::before, *::after { box-sizing: border-box; }

body {
  margin: 0;
  background: #0b1410;
  color: #e6ffe0;
  font-family: system-ui, sans-serif;
  min-height: 200vh;
}

.site-header {
  background: #13261c;
  padding: 12px 24px;
}

.card {
  margin: 24px;
  padding: 24px;
  border: 1px solid #2c4a37;
  border-radius: 12px;
}

.badge {
  background: #a3ff66;
  color: #0b1410;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 0.75rem;
}

.dialog {
  background: #1b2540;
  padding: 16px 24px;
  border-radius: 12px;
}
`,
        },
        checks: [
          check.style('sticky', 'The header is sticky', 'header', 'position', '^sticky$'),
          check.style('sticky-top', 'The header sticks at top: 0', 'header', 'top', '^0px$'),
          check.style('card', 'Cards are position: relative', '.card', 'position', '^relative$'),
          check.style('badge', 'Badges are position: absolute', '.badge', 'position', '^absolute$'),
          check.style('badge-top', 'Badges sit at the top', '.badge', 'top', '^\\d+(\\.\\d+)?px$'),
          check.style('badge-right', 'Badges sit at the right', '.badge', 'right', '^\\d+(\\.\\d+)?px$'),
          check.style('dialog', 'The dialog is position: fixed', '.dialog', 'position', '^fixed$'),
          check.style('dialog-z', 'The dialog has a z-index', '.dialog', 'z-index', '^auto$', { negate: true }),
        ],
        hints: [
          'Four elements need a position value: header, .card, .badge and .dialog.',
          'An absolute child is placed against the nearest ancestor that is not static, so the card needs position: relative.',
          '.badge { position: absolute; top: 12px; right: 12px; }  .dialog { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 10; }',
        ],
        solution: {
          html: page('Lantern Post', `  <header class="site-header"><h1>Lantern Post</h1></header>
  <main>
    <article class="card"><span class="badge">New</span><h2>Ember lantern</h2><p>Burns for a week on one drop of oil.</p></article>
    <article class="card"><span class="badge">Rare</span><h2>Moon lantern</h2><p>Only glows when the moon is up.</p></article>
    <article class="card"><span class="badge">Sold out</span><h2>Spark lantern</h2><p>Flickers in Morse code.</p></article>
  </main>
  <div class="dialog" role="dialog" aria-label="Trail notice"><p>The night market opens at dusk.</p></div>`, { css: true }),
          css: `*, *::before, *::after { box-sizing: border-box; }

body {
  margin: 0;
  background: #0b1410;
  color: #e6ffe0;
  font-family: system-ui, sans-serif;
  min-height: 200vh;
}

.site-header {
  position: sticky;
  top: 0;
  z-index: 5;
  background: #13261c;
  padding: 12px 24px;
}

.card {
  position: relative;
  margin: 24px;
  padding: 24px;
  border: 1px solid #2c4a37;
  border-radius: 12px;
}

.badge {
  position: absolute;
  top: 12px;
  right: 12px;
  background: #a3ff66;
  color: #0b1410;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 0.75rem;
}

.dialog {
  position: fixed;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: 10;
  background: #1b2540;
  padding: 16px 24px;
  border-radius: 12px;
}
`,
        },
        explanation: 'relative + absolute is the classic pair for corner badges. fixed pins to the viewport, sticky gives you headers that follow the scroll, and z-index decides who sits on top.',
      }),
    ],
  },
]
