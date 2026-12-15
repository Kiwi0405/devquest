import type { MissionContent } from '../content'
import { check, code, concept, md, page, q, quiz } from '../builders'

const base = `*, *::before, *::after { box-sizing: border-box; }

body {
  margin: 0;
  padding: 24px;
  background: #0b1410;
  color: #e6ffe0;
  font-family: system-ui, sans-serif;
}
`

/** Foundation Forest, chapters 6–8: Flex Falls, Grid Glade, Responsive Ridge. */
export const FOREST_LAYOUT: MissionContent[] = [
  // ───────────────────────── Flex Falls ─────────────────────────
  {
    missionId: 'forest-flex-1',
    steps: [
      concept('Flexbox: layout along one line', md(
        '`display: flex` turns an element into a **flex container**. Its direct children become **flex items** laid out along the **main axis** (a row by default).',
        '- `justify-content` spaces items along the main axis: `flex-start`, `center`, `space-between`, `space-around`…',
        '- `align-items` aligns them across it: `stretch`, `center`, `flex-start`…',
        '- `gap` puts space between items, with no margin hacks.',
        '- `flex-direction: column` turns the main axis vertical.',
        '',
        'Items can grow and shrink: `flex: 1` (short for `flex-grow: 1; flex-shrink: 1; flex-basis: 0`) makes an item take the free space.',
      ), { language: 'css', code: '.row {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 16px;\n}\n.row .wide { flex: 1; }' }),
      quiz('Flex check', [
        q('f1-q1', 'In a default flex row, which property centres items vertically?', ['justify-content: center', 'align-items: center', 'vertical-align: middle', 'text-align: center'], 1,
          'align-items works across the main axis. In a row, that is vertical.'),
        q('f1-q2', 'What does `flex-grow: 1` do?', ['Makes the item 1px larger', 'Lets the item take a share of the free space', 'Stops the item shrinking', 'Moves the item first'], 1,
          'flex-grow distributes free space: an item with 1 takes one share.'),
      ]),
      code({
        title: 'Ride the current',
        instructions: md(
          'The stepping stones drift apart. Line them up with Flexbox:',
          '- Make `.stones` a flex container.',
          '- Spread the stones along the row with `justify-content` and centre them vertically with `align-items: center`.',
          '- Put a `gap` between them.',
          '- Let the `.stone.big` stone **grow** to fill the free space.',
        ),
        starter: {
          html: page('Flex Falls', `  <main>
    <h1>Flex Falls</h1>
    <div class="stones">
      <div class="stone">1</div>
      <div class="stone big">2</div>
      <div class="stone tall">3</div>
    </div>
  </main>`, { css: true }),
          css: `${base}
.stones {
  border: 1px dashed #2c4a37;
  padding: 12px;
  min-height: 160px;
}

.stone {
  background: #13261c;
  border: 2px solid #a3ff66;
  border-radius: 12px;
  padding: 16px 24px;
}

.stone.tall {
  padding-block: 40px;
}
`,
        },
        checks: [
          check.style('flex', '.stones is a flex container', '.stones', 'display', '^(flex|inline-flex)$'),
          check.style('justify', '.stones sets justify-content', '.stones', 'justify-content', '^(normal|flex-start|start)$', { negate: true }),
          check.style('align', 'Stones are centred vertically', '.stones', 'align-items', '^center$'),
          check.style('gap', '.stones has a gap', '.stones', 'column-gap', '^(normal|0px)$', { negate: true }),
          check.style('grow', '.stone.big grows', '.stone.big', 'flex-grow', '^0$', { negate: true }),
        ],
        hints: [
          'All of the layout properties go on the container, .stones. Only the growth goes on the item.',
          'display: flex; then justify-content, align-items and gap on .stones.',
          '.stones { display: flex; justify-content: space-between; align-items: center; gap: 16px; }  .stone.big { flex-grow: 1; }',
        ],
        solution: {
          html: page('Flex Falls', `  <main>
    <h1>Flex Falls</h1>
    <div class="stones">
      <div class="stone">1</div>
      <div class="stone big">2</div>
      <div class="stone tall">3</div>
    </div>
  </main>`, { css: true }),
          css: `${base}
.stones {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  border: 1px dashed #2c4a37;
  padding: 12px;
  min-height: 160px;
}

.stone {
  background: #13261c;
  border: 2px solid #a3ff66;
  border-radius: 12px;
  padding: 16px 24px;
}

.stone.big {
  flex-grow: 1;
}

.stone.tall {
  padding-block: 40px;
}
`,
        },
        explanation: 'Flexbox handles one-dimensional layout: you describe how items share a line, and the browser does the maths. gap replaces fiddly margins, and flex-grow lets one item absorb the leftover space.',
      }),
    ],
  },
  {
    missionId: 'forest-flex-2',
    steps: [
      concept('Wrapping and responsive navs', md(
        'By default, flex items stay on **one line** and shrink to fit. When they cannot shrink further, they overflow, and phones get a horizontal scrollbar.',
        '- `flex-wrap: wrap` lets items flow onto new lines.',
        '- Navigation links belong in a list (`<ul>`) inside `<nav>`. Remove the bullets with `list-style: none` and the default padding with `padding: 0`.',
        '- `order` can change visual order, but keep it consistent with the HTML order so keyboard users are not confused.',
      )),
      code({
        title: 'Navigation rapids',
        instructions: md(
          'The trail navigation overflows on phones. Fix it so it **wraps gracefully**:',
          '- `.links` is a flex container that **wraps**, with no bullets.',
          '- The header `.rapids` puts the logo and the nav side by side with Flexbox.',
          '- Nothing scrolls sideways on a 375px-wide phone.',
        ),
        starter: {
          html: page('Navigation Rapids', `  <header class="rapids">
    <a class="logo" href="#">Rapids</a>
    <nav aria-label="Trails">
      <ul class="links">
        <li><a href="#grove">Grove</a></li>
        <li><a href="#falls">Falls</a></li>
        <li><a href="#ridge">Ridge</a></li>
        <li><a href="#glade">Glade</a></li>
        <li><a href="#hollow">Hollow</a></li>
        <li><a href="#canopy">Canopy</a></li>
        <li><a href="#clearing">Clearing</a></li>
      </ul>
    </nav>
  </header>
  <main><h1>Navigation Rapids</h1><p>Seven trails leave from this camp.</p></main>`, { css: true }),
          css: `${base}
.links {
  display: flex;
  gap: 12px;
}

.links li {
  flex-shrink: 0;
}

.links a {
  display: block;
  padding: 8px 16px;
  border: 1px solid #2c4a37;
  border-radius: 999px;
  color: #a3ff66;
  text-decoration: none;
}
`,
        },
        checks: [
          check.style('links-flex', '.links is a flex container', '.links', 'display', '^flex$'),
          check.style('wrap', '.links wraps onto new lines', '.links', 'flex-wrap', '^wrap$'),
          check.style('bullets', 'No list bullets', '.links', 'list-style-type', '^none$'),
          check.style('header-flex', '.rapids uses Flexbox', '.rapids', 'display', '^flex$'),
          check.noOverflow(),
        ],
        hints: [
          'The items cannot shrink (flex-shrink: 0), so without wrapping they push past the screen edge.',
          'Add flex-wrap: wrap and list-style: none to .links, and display: flex to .rapids.',
          '.rapids { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; }  .links { flex-wrap: wrap; list-style: none; padding: 0; margin: 0; }',
        ],
        solution: {
          html: page('Navigation Rapids', `  <header class="rapids">
    <a class="logo" href="#">Rapids</a>
    <nav aria-label="Trails">
      <ul class="links">
        <li><a href="#grove">Grove</a></li>
        <li><a href="#falls">Falls</a></li>
        <li><a href="#ridge">Ridge</a></li>
        <li><a href="#glade">Glade</a></li>
        <li><a href="#hollow">Hollow</a></li>
        <li><a href="#canopy">Canopy</a></li>
        <li><a href="#clearing">Clearing</a></li>
      </ul>
    </nav>
  </header>
  <main><h1>Navigation Rapids</h1><p>Seven trails leave from this camp.</p></main>`, { css: true }),
          css: `${base}
.rapids {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.logo {
  color: #e6ffe0;
  font-weight: 700;
  font-size: 1.25rem;
}

.links {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.links li {
  flex-shrink: 0;
}

.links a {
  display: block;
  padding: 8px 16px;
  border: 1px solid #2c4a37;
  border-radius: 999px;
  color: #a3ff66;
  text-decoration: none;
}
`,
        },
        explanation: 'Wrapping turns a fragile single line into a layout that adapts to any width without media queries. Keeping links in a list inside <nav> also tells screen readers how many trails there are.',
      }),
    ],
  },

  // ───────────────────────── Grid Glade ─────────────────────────
  {
    missionId: 'forest-grid-1',
    steps: [
      concept('CSS Grid: rows and columns', md(
        '`display: grid` creates a two-dimensional layout. You define **tracks** (columns and rows) on the container:',
        '- `grid-template-columns: 200px 1fr 1fr` gives three columns. `fr` is a fraction of the free space.',
        '- `repeat(3, 1fr)` is shorthand for `1fr 1fr 1fr`.',
        '- `minmax(150px, 1fr)` means "at least 150px, at most one share".',
        '- `gap` sets space between rows and columns.',
        '',
        'Items can span tracks: `grid-column: span 2` takes two columns, and `grid-column: 1 / 3` places an item from line 1 to line 3.',
      ), { language: 'css', code: '.garden {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n}\n.feature {\n  grid-column: span 2;\n}' }),
      quiz('Grid check', [
        q('g1-q1', 'How many columns does `grid-template-columns: 100px repeat(2, 1fr)` create?', ['1', '2', '3', '4'], 2,
          'One 100px column plus two 1fr columns: three.'),
        q('g1-q2', 'When is Grid usually a better choice than Flexbox?', ['Laying out items in a single row', 'Two-dimensional layouts with rows and columns', 'Centring one icon', 'Never'], 1,
          'Flexbox is one-dimensional; Grid controls rows and columns together.'),
      ]),
      code({
        title: 'Plant the grid',
        instructions: md(
          'Give the glade order:',
          '- Make `.garden` a grid with **three columns** and a `gap`.',
          '- Make the `.feature` garden **span two columns**.',
        ),
        starter: {
          html: page('Grid Glade', `  <main>
    <h1>Grid Glade</h1>
    <div class="garden">
      <div class="plot feature">Moonflower bed</div>
      <div class="plot">Fern ring</div>
      <div class="plot">Glowcap patch</div>
      <div class="plot">Herb spiral</div>
      <div class="plot">Seed vault</div>
    </div>
  </main>`, { css: true }),
          css: `${base}
.plot {
  background: #13261c;
  border: 1px solid #2c4a37;
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 8px;
}

.feature {
  border-color: #a3ff66;
}
`,
        },
        checks: [
          check.style('grid', '.garden is a grid', '.garden', 'display', '^grid$'),
          check.style('columns', '.garden has three columns', '.garden', 'grid-template-columns', '^\\S+ \\S+ \\S+$'),
          check.style('gap', '.garden has a gap', '.garden', 'column-gap', '^(normal|0px)$', { negate: true }),
          check.style('span', '.feature spans two columns', '.feature', 'grid-column', '(^|/ )span 2$|^1 / 3$|^2 / 4$'),
        ],
        hints: [
          'The container sets the tracks; the item decides how many tracks it spans.',
          'Use grid-template-columns: repeat(3, 1fr) and gap on .garden.',
          '.garden { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }  .feature { grid-column: span 2; }',
        ],
        solution: {
          html: page('Grid Glade', `  <main>
    <h1>Grid Glade</h1>
    <div class="garden">
      <div class="plot feature">Moonflower bed</div>
      <div class="plot">Fern ring</div>
      <div class="plot">Glowcap patch</div>
      <div class="plot">Herb spiral</div>
      <div class="plot">Seed vault</div>
    </div>
  </main>`, { css: true }),
          css: `${base}
.garden {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.plot {
  background: #13261c;
  border: 1px solid #2c4a37;
  border-radius: 12px;
  padding: 24px;
}

.feature {
  grid-column: span 2;
  border-color: #a3ff66;
}
`,
        },
        explanation: 'Grid lets the container own the layout: three equal tracks, consistent gaps, and a feature item that spans two. Notice that the margin hack on .plot is no longer needed, because gap handles spacing.',
      }),
    ],
  },
  {
    missionId: 'forest-grid-2',
    steps: [
      concept('Grids that fill themselves', md(
        'You do not always need media queries. This one line creates as many columns as fit, each at least 160px wide:',
        '',
        '`grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));`',
        '',
        '- `auto-fill` keeps empty tracks if there are few items; `auto-fit` collapses them so items stretch.',
        '- Images inside grid cells should be fluid: `width: 100%; height: auto;` so they never overflow their cell.',
        '- Grid and Flexbox combine well: Grid for the gallery, Flexbox inside each card.',
      )),
      code({
        title: 'The living gallery',
        instructions: md(
          'The gallery is one long row that overflows phones. Rebuild it:',
          '- `.gallery` is a **grid** that uses `repeat(auto-fill, minmax(…))` (or `auto-fit`).',
          '- Images are fluid, with `max-width: 100%` (or `width: 100%`).',
          '- No sideways scrolling at 375px, and the number of columns changes between phone and desktop.',
        ),
        starter: {
          html: page('The Living Gallery', `  <main>
    <h1>The Living Gallery</h1>
    <div class="gallery">
      <figure><img src="assets/glowcap.svg" alt="Glowing mushrooms"><figcaption>Glowcaps</figcaption></figure>
      <figure><img src="assets/moth.svg" alt="A pale moth with cyan wings"><figcaption>Night moth</figcaption></figure>
      <figure><img src="assets/waystone.svg" alt="A carved waystone"><figcaption>Waystone</figcaption></figure>
      <figure><img src="assets/lantern.svg" alt="A lantern on a branch"><figcaption>Lantern</figcaption></figure>
      <figure><img src="assets/fern.svg" alt="A curled fern"><figcaption>Fern</figcaption></figure>
      <figure><img src="assets/river.svg" alt="A river under starlight"><figcaption>River</figcaption></figure>
    </div>
  </main>`, { css: true }),
          css: `${base}
.gallery {
  display: flex;
  gap: 16px;
}

.gallery img {
  width: 220px;
}

figcaption {
  color: #a3aed0;
  margin-top: 8px;
}
`,
        },
        checks: [
          check.style('grid', '.gallery is a grid', '.gallery', 'display', '^grid$'),
          check.source('auto', 'Uses repeat(auto-fill/auto-fit, minmax(…))', 'css', 'repeat\\(\\s*auto-(fill|fit)\\s*,\\s*minmax\\(', { flags: 'i' }),
          check.style('fluid', 'Gallery images are fluid (max-width: 100%)', '.gallery img', 'max-width', '^100%$'),
          check.noOverflow(),
          check.responsive('adapts', 'The column count changes between phone and desktop', '.gallery', ['grid-template-columns']),
        ],
        hints: [
          'Fixed 220px images in a single non-wrapping row cannot fit on a phone.',
          'Switch .gallery to display: grid with an auto-fill/minmax track list, and make the images fluid.',
          '.gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 16px; }  .gallery img { width: 100%; max-width: 100%; height: auto; }',
        ],
        solution: {
          html: page('The Living Gallery', `  <main>
    <h1>The Living Gallery</h1>
    <div class="gallery">
      <figure><img src="assets/glowcap.svg" alt="Glowing mushrooms"><figcaption>Glowcaps</figcaption></figure>
      <figure><img src="assets/moth.svg" alt="A pale moth with cyan wings"><figcaption>Night moth</figcaption></figure>
      <figure><img src="assets/waystone.svg" alt="A carved waystone"><figcaption>Waystone</figcaption></figure>
      <figure><img src="assets/lantern.svg" alt="A lantern on a branch"><figcaption>Lantern</figcaption></figure>
      <figure><img src="assets/fern.svg" alt="A curled fern"><figcaption>Fern</figcaption></figure>
      <figure><img src="assets/river.svg" alt="A river under starlight"><figcaption>River</figcaption></figure>
    </div>
  </main>`, { css: true }),
          css: `${base}
.gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 16px;
}

.gallery figure {
  margin: 0;
}

.gallery img {
  display: block;
  width: 100%;
  max-width: 100%;
  height: auto;
  border-radius: 12px;
}

figcaption {
  color: #a3aed0;
  margin-top: 8px;
}
`,
        },
        explanation: 'auto-fill + minmax is "responsive without media queries": the browser fits as many columns as the space allows. Fluid images make sure nothing ever pokes out of its cell.',
      }),
    ],
  },

  // ───────────────────────── Responsive Ridge ─────────────────────────
  {
    missionId: 'forest-responsive-1',
    steps: [
      concept('Mobile first', md(
        'Phones need the **viewport meta tag**, or they pretend to be a 980px desktop and shrink everything:',
        '`<meta name="viewport" content="width=device-width, initial-scale=1">`',
        '',
        '**Mobile-first CSS** writes the simple, single-column layout first, then adds complexity for larger screens with `min-width` media queries:',
      ), { language: 'css', code: '.cards {\n  display: grid;\n  gap: 16px;\n  grid-template-columns: 1fr; /* phones */\n}\n\n@media (min-width: 768px) {\n  .cards {\n    grid-template-columns: repeat(3, 1fr);\n  }\n}' }),
      concept('Fluid images and type', md(
        '- `img { max-width: 100%; height: auto; }` stops images from overflowing their container.',
        '- `clamp(min, preferred, max)` gives fluid type: `font-size: clamp(1.75rem, 5vw, 3rem)` grows with the screen but stays within limits.',
      )),
      code({
        title: 'Mobile first ascent',
        instructions: md(
          'This page was built desktop-first and is unusable on phones. Rewrite it **mobile first**:',
          '- Add the viewport meta tag.',
          '- `.cards` shows **one column** on a 375px phone and **three columns** at 1024px, using a `min-width` media query.',
          '- Images are fluid (`max-width: 100%`).',
        ),
        starter: {
          html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Mobile First Ascent</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <main>
    <h1>Mobile First Ascent</h1>
    <div class="cards">
      <article class="card"><img src="assets/ridge.svg" alt="The ridge at dawn"><h2>Dawn camp</h2><p>Start before sunrise.</p></article>
      <article class="card"><img src="assets/lantern.svg" alt="A lantern on a branch"><h2>Midway hut</h2><p>Refill your lanterns.</p></article>
      <article class="card"><img src="assets/river.svg" alt="A river under starlight"><h2>Summit</h2><p>See all six worlds.</p></article>
    </div>
  </main>
</body>
</html>
`,
          css: `${base}
.cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.card img {
  width: 320px;
}
`,
        },
        checks: [
          check.attr('viewport', 'A viewport meta tag with width=device-width', 'meta[name="viewport"]', 'content', 'width=device-width'),
          check.source('min-width', 'Uses a min-width media query', 'css', '@media[^{]*\\(\\s*min-width', { flags: 'i' }),
          { ...check.style('phone', 'One column on a 375px phone', '.cards', 'grid-template-columns', '^\\S+$'), viewport: 375 },
          { ...check.style('desktop', 'Three columns at 1024px', '.cards', 'grid-template-columns', '^\\S+ \\S+ \\S+$'), viewport: 1024 },
          check.style('fluid', 'Images are fluid (max-width: 100%)', '.card img', 'max-width', '^100%$'),
          check.noOverflow(),
        ],
        hints: [
          'Write the phone layout as the default, then use a media query to add columns on wider screens.',
          'Default: grid-template-columns: 1fr. Then @media (min-width: 768px) { .cards { grid-template-columns: repeat(3, 1fr); } }',
          'Replace width: 320px on the images with max-width: 100%; height: auto; and add <meta name="viewport" content="width=device-width, initial-scale=1"> to the head.',
        ],
        solution: {
          html: page('Mobile First Ascent', `  <main>
    <h1>Mobile First Ascent</h1>
    <div class="cards">
      <article class="card"><img src="assets/ridge.svg" alt="The ridge at dawn"><h2>Dawn camp</h2><p>Start before sunrise.</p></article>
      <article class="card"><img src="assets/lantern.svg" alt="A lantern on a branch"><h2>Midway hut</h2><p>Refill your lanterns.</p></article>
      <article class="card"><img src="assets/river.svg" alt="A river under starlight"><h2>Summit</h2><p>See all six worlds.</p></article>
    </div>
  </main>`, { css: true }),
          css: `${base}
h1 {
  font-size: clamp(1.75rem, 5vw, 3rem);
}

.cards {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

.card img {
  display: block;
  max-width: 100%;
  height: auto;
  border-radius: 12px;
}

@media (min-width: 768px) {
  .cards {
    grid-template-columns: repeat(3, 1fr);
  }
}
`,
        },
        explanation: 'Mobile first means the smallest screen gets the simplest, fastest CSS, and bigger screens layer on extra columns. The viewport tag makes phones honour your layout instead of zooming out.',
      }),
    ],
  },
  {
    missionId: 'forest-responsive-2',
    steps: [
      concept('Contrast, focus and motion', md(
        '- **Contrast:** WCAG AA asks for at least **4.5:1** between normal text and its background (3:1 for large text). Low contrast is the most common accessibility bug on the web.',
        '- **Focus:** keyboard users need to see where they are. Never remove outlines without a replacement. Style `:focus-visible`, which shows for keyboard focus but not mouse clicks.',
        '- **Motion:** some people get dizzy or nauseous from animation. Respect their system setting:',
      ), { language: 'css', code: 'a:focus-visible {\n  outline: 3px solid #00e5ff;\n  outline-offset: 3px;\n}\n\n@media (prefers-reduced-motion: reduce) {\n  * { animation: none !important; transition: none !important; }\n}' }),
      code({
        title: 'Debug: contrast and focus',
        instructions: md(
          'At dusk the trail markers vanish. Fix three accessibility bugs:',
          '- `.marker` text must reach a contrast of **4.5:1** against its background.',
          '- Restore visible keyboard focus: remove `outline: none` and add a `:focus-visible` style.',
          '- Stop the pulsing animation for people who prefer reduced motion (`prefers-reduced-motion`).',
        ),
        starter: {
          html: page('Dusk Trail', `  <main>
    <h1>Dusk Trail</h1>
    <p class="marker">Marker 7: turn left at the glowing stump.</p>
    <p class="marker">Marker 8: the bridge is safe to cross.</p>
    <nav aria-label="Trail"><a href="#back">Back to camp</a> <a href="#next">Next marker</a></nav>
  </main>`, { css: true }),
          css: `${base}
.marker {
  background: #13261c;
  color: #3d5a46;
  padding: 12px 16px;
  border-radius: 8px;
  animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
  50% { opacity: 0.6; }
}

a {
  color: #a3ff66;
  margin-right: 16px;
}

a:focus {
  outline: none;
}
`,
        },
        checks: [
          check.contrast('contrast', 'Marker text has a contrast of at least 4.5:1', '.marker', 4.5),
          check.source('no-outline-none', 'No outline: none / outline: 0', 'css', 'outline\\s*:\\s*(none|0)\\s*(;|})', { flags: 'i', negate: true }),
          check.source('focus-visible', 'A :focus-visible style', 'css', ':focus-visible\\s*[,{]', { flags: 'i' }),
          check.source('reduced-motion', 'Respects prefers-reduced-motion', 'css', '@media[^{]*prefers-reduced-motion', { flags: 'i' }),
        ],
        hints: [
          'Three separate bugs: a colour, a focus rule and an animation.',
          'Pick a much lighter marker colour (e.g. #cfeedd). Replace a:focus { outline: none } with an a:focus-visible outline.',
          '@media (prefers-reduced-motion: reduce) { .marker { animation: none; } }  a:focus-visible { outline: 3px solid #00e5ff; outline-offset: 3px; }',
        ],
        solution: {
          html: page('Dusk Trail', `  <main>
    <h1>Dusk Trail</h1>
    <p class="marker">Marker 7: turn left at the glowing stump.</p>
    <p class="marker">Marker 8: the bridge is safe to cross.</p>
    <nav aria-label="Trail"><a href="#back">Back to camp</a> <a href="#next">Next marker</a></nav>
  </main>`, { css: true }),
          css: `${base}
.marker {
  background: #13261c;
  color: #d6f5e1;
  padding: 12px 16px;
  border-radius: 8px;
  animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
  50% { box-shadow: 0 0 0 4px #a3ff6633; }
}

a {
  color: #a3ff66;
  margin-right: 16px;
}

a:focus-visible {
  outline: 3px solid #00e5ff;
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  .marker {
    animation: none;
  }
}
`,
        },
        explanation: 'The markers now meet WCAG AA contrast, keyboard users can see their focus again, and people who asked their device for less motion get a still page. The pulse also animates a glow instead of fading the text, so contrast never drops.',
      }),
    ],
  },
]
