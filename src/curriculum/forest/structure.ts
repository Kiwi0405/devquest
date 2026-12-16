import type { MissionContent } from '../content'
import { check, code, concept, md, page, q, quiz } from '../builders'

/** Foundation Forest, chapters 1–3: Roots of the Web, Semantic Grove, Form Clearing. */
export const FOREST_STRUCTURE: MissionContent[] = [
  // ───────────────────────── Roots of the Web ─────────────────────────
  {
    missionId: 'forest-roots-1',
    steps: [
      concept('What a browser does with HTML', md(
        'When you open a page, the browser downloads a text file written in **HTML** (HyperText Markup Language).',
        'It reads that text from top to bottom and builds a tree of objects called the **DOM** (Document Object Model). Then it works out styles, lays the boxes out and paints pixels.',
        '',
        'HTML describes *what things are*: a heading, a paragraph, a link, an image. It does not describe how they look (that is CSS) or how they behave (that is JavaScript).',
      )),
      concept('The HTML5 skeleton', md(
        'Every page you write should start from the same skeleton:',
        '- `<!DOCTYPE html>` tells the browser to use modern standards mode. Without it, browsers fall back to old "quirks mode".',
        '- `<html lang="en">` is the root element. `lang` tells screen readers and translators which language the page is in.',
        '- `<head>` holds information *about* the page: the character set, the title shown in the browser tab, and links to stylesheets.',
        '- `<body>` holds everything the visitor actually sees.',
        '',
        '**Shortcut, just like VS Code:** in the editor, type `!` on an empty line and press **Tab** (or Enter) to insert this whole skeleton. Use it once you know what every line does.',
      ), { language: 'html', code: page('My first page', '  <h1>Hello, forest</h1>\n  <p>This is a paragraph.</p>') }),
      quiz('Check your understanding', [
        q('r1-q1', 'What does the browser build from your HTML before it can paint the page?', ['A stylesheet', 'The DOM tree', 'A JavaScript bundle', 'A screenshot'], 1,
          'The browser parses HTML into the DOM, a tree of element objects. Styles and layout are then applied to that tree.'),
        q('r1-q2', 'Where does the text shown in the browser tab come from?', ['The first <h1>', 'The <title> inside <head>', 'The file name', 'The lang attribute'], 1,
          'The <title> element inside <head> sets the tab text. It is also what search engines and bookmarks show.'),
      ]),
      code({
        title: 'Wake the gate terminal',
        instructions: md(
          'The terminal at the forest gate only boots from a **valid HTML5 document**.',
          '- Add the doctype and set the page language with `lang`.',
          '- Give the document a `<head>` with `<meta charset="UTF-8">` and a non-empty `<title>`.',
          '- In the body, add an `<h1>` that says **The gate is open**.',
        ),
        starter: {
          html: '<html>\n<body>\n  <!-- Write a valid HTML5 document here. -->\n  <!-- The main heading should announce: The gate is open -->\n</body>\n</html>\n',
        },
        checks: [
          check.doctype(),
          check.attr('lang', '<html> has a lang attribute', 'html', 'lang', '^[a-zA-Z]{2,3}(-[a-zA-Z0-9]+)*$'),
          check.exists('charset', 'A <meta charset> in the head', 'head meta[charset]'),
          check.text('title', 'A non-empty <title>', 'title', '\\S'),
          check.text('h1', 'An <h1> that says "The gate is open"', 'h1', 'gate is open'),
        ],
        hints: [
          'A valid document needs four parts: the doctype, the html root, a head and a body.',
          'The doctype goes on the very first line: <!DOCTYPE html>. The language goes on the root: <html lang="en">.',
          'Your head could look like: <head> <meta charset="UTF-8"> <title>Forest Gate</title> </head>',
        ],
        solution: {
          html: page('Forest Gate Terminal', '  <h1>The gate is open</h1>\n  <p>Signal restored. Welcome, ranger.</p>').replace('  <meta name="viewport" content="width=device-width, initial-scale=1">\n', ''),
        },
        explanation: 'The doctype switches on standards mode, lang helps assistive tech pronounce your text correctly, charset makes sure characters like é and ✓ display properly, and the title names the tab. This skeleton is the start of every page you will build.',
      }),
    ],
  },
  {
    missionId: 'forest-roots-2',
    steps: [
      concept('Elements, nesting and attributes', md(
        'An **element** is an opening tag, some content and a closing tag: `<p>Hello</p>`. Some elements are *void* and have no closing tag, such as `<img>` and `<meta>`.',
        '',
        'Elements **nest** like boxes inside boxes. The rule: close them in the reverse order you opened them.',
        '- Right: `<p><strong>Warning:</strong> wet path</p>`',
        '- Wrong: `<p><strong>Warning:</p></strong>` (the tags cross over)',
        '',
        '**Attributes** add extra information to an element: `href` on links, `src` and `alt` on images, `id` to give an element a unique name.',
      ), { language: 'html', code: '<a href="https://developer.mozilla.org">MDN Web Docs</a>\n<img src="assets/lantern.svg" alt="A glowing lantern on a branch">\n<p id="intro">Unique names use the id attribute.</p>' }),
      quiz('Spot the problem', [
        q('r2-q1', 'Which line is nested correctly?', ['<em><p>Text</em></p>', '<p><em>Text</p></em>', '<p><em>Text</em></p>', '<p><em>Text</p>'], 2,
          'Close tags in reverse order: em opened last, so it closes first.'),
        q('r2-q2', 'Which attribute describes an image for people who cannot see it?', ['title', 'src', 'alt', 'href'], 2,
          'alt is read by screen readers and shown if the image fails to load.'),
      ]),
      code({
        title: 'Carve the waystones',
        instructions: md(
          'The forest waystones are broken. Repair them:',
          '- Fix the crossed-over `<p>` and `<strong>` tags.',
          '- Give the image a meaningful `alt` description.',
          '- Add a second paragraph with `id="trail-notes"`.',
          '- Inside it, add a link (`<a href>`) to **https://developer.mozilla.org** so travellers can learn more.',
        ),
        starter: {
          html: page('Waystones', `  <h1>Forest Waystones</h1>
  <p><strong>Old path:</p></strong> overgrown since the last update.
  <img src="assets/waystone.svg">
  <!-- Add a paragraph with id="trail-notes" containing a link to MDN -->`),
        },
        checks: [
          check.exists('h1', 'Keep the <h1> heading', 'h1', 1, 1),
          check.source('nesting', 'No crossed-over </p></strong> tags', 'html', '</p>\\s*</strong>', { flags: 'i', negate: true }),
          check.exists('paragraphs', 'At least two paragraphs', 'p', 2),
          check.exists('img', 'Keep the waystone image', 'img'),
          check.alt('The image has an alt description'),
          check.exists('notes', 'A paragraph with id="trail-notes"', 'p#trail-notes'),
          check.exists('mdn', 'A link to https://developer.mozilla.org', '#trail-notes a[href^="https://developer.mozilla.org"]'),
        ],
        hints: [
          'Three things are missing or broken: the nesting, the alt text and the notes paragraph with its link.',
          'Close <strong> before </p>. Add alt="…" to <img>. A link looks like <a href="URL">link text</a>.',
          '<p id="trail-notes">Read the <a href="https://developer.mozilla.org/en-US/docs/Web/HTML">MDN HTML guide</a>.</p>',
        ],
        solution: {
          html: page('Waystones', `  <h1>Forest Waystones</h1>
  <p><strong>Old path:</strong> overgrown since the last update.</p>
  <img src="assets/waystone.svg" alt="A moss-covered waystone carved with a glowing arrow">
  <p id="trail-notes">Before you travel, read the <a href="https://developer.mozilla.org/en-US/docs/Web/HTML">MDN guide to HTML</a>.</p>`),
        },
        explanation: 'Browsers try to repair crossed tags, but the result is unpredictable. Clean nesting keeps the DOM what you meant. Alt text makes images usable for everyone, and ids give elements unique names you can link to or style.',
      }),
    ],
  },
  {
    missionId: 'forest-roots-3',
    steps: [
      concept('From URL to pixels', md(
        'What happens when you type a web address and press Enter?',
        '- **DNS lookup:** the browser asks DNS to turn the domain name (like `example.com`) into the server\'s IP address.',
        '- **Request:** it opens a connection (over HTTPS this is encrypted with TLS) and sends an HTTP request, such as `GET /index.html`.',
        '- **Response:** the server answers with a status code (200 OK, 404 Not Found…) and the HTML.',
        '- **Parse:** the browser builds the DOM from the HTML and fetches the CSS, images and scripts it references.',
        '- **Render:** it combines DOM and CSS, calculates layout, and paints.',
        '',
        'Three languages share the work: **HTML** is the structure, **CSS** is the presentation, **JavaScript** is the behaviour.',
      )),
      quiz('The forest spirits\' test', [
        q('r3-q1', 'What does DNS do?', ['Encrypts the connection', 'Turns a domain name into an IP address', 'Renders the page', 'Stores cookies'], 1,
          'DNS is the internet\'s address book: it maps names like example.com to IP addresses.'),
        q('r3-q2', 'Which status code means the page was not found?', ['200', '301', '404', '500'], 2,
          '404 Not Found. 200 is success, 301 is a permanent redirect, 500 is a server error.'),
        q('r3-q3', 'What is the right order?', ['Render → request → parse', 'Request → response → parse → render', 'Parse → request → render', 'Response → request → render'], 1,
          'The browser requests, receives the response, parses it into the DOM, then renders.'),
        q('r3-q4', 'Which language is responsible for the *behaviour* of a page?', ['HTML', 'CSS', 'JavaScript', 'HTTP'], 2,
          'HTML = structure, CSS = presentation, JavaScript = behaviour. HTTP is the protocol that carries them.'),
        q('r3-q5', 'What does the S in HTTPS give you?', ['Speed', 'An encrypted, authenticated connection', 'Search engine ranking only', 'Smaller files'], 1,
          'HTTPS uses TLS to encrypt traffic and prove you are talking to the real server.'),
      ]),
    ],
  },

  // ───────────────────────── Semantic Grove ─────────────────────────
  {
    missionId: 'forest-semantic-1',
    steps: [
      concept('Semantic HTML: name every region', md(
        'A `<div>` means nothing. It is an anonymous box. **Semantic elements** say what a region *is*, so browsers, search engines and screen readers understand the page:',
        '- `<header>`: introductory content, usually the site name and navigation.',
        '- `<nav>`: a block of major navigation links.',
        '- `<main>`: the main content. Use it **once** per page.',
        '- `<article>`: a self-contained piece, like a post or a card that makes sense on its own.',
        '- `<section>`: a themed group of content, normally with a heading.',
        '- `<footer>`: closing information such as credits or links.',
        '',
        'Screen-reader users can jump straight between these **landmarks**, the way sighted users scan a page.',
      ), { language: 'html', code: '<header>\n  <h1>Grove Journal</h1>\n  <nav><a href="#log">Log</a></nav>\n</header>\n<main>\n  <article>\n    <h2>Day 1</h2>\n    <p>…</p>\n  </article>\n</main>\n<footer>…</footer>' }),
      concept('A logical heading outline', md(
        'Headings `<h1>` to `<h6>` form an outline, like a table of contents.',
        '- Use **one** `<h1>` for the page title.',
        '- Go down one level at a time: an `<h2>` section can contain `<h3>`s, but don\'t jump from `<h2>` to `<h4>`.',
        '- Pick headings for structure, never for size. Size is CSS\'s job.',
      )),
      code({
        title: 'Give every branch its name',
        instructions: md(
          'This journal is built from anonymous `<div>`s. Replace them with semantic elements:',
          '- `div.header` → `<header>`, `div.nav` → `<nav>`, `div.main` → `<main>`, `div.footer` → `<footer>`.',
          '- Each journal entry (`div.post`) becomes an `<article>`.',
          '- Keep the heading outline logical.',
        ),
        starter: {
          html: page('Grove Journal', `  <div class="header">
    <h1>Grove Journal</h1>
    <div class="nav"><a href="#log">Log</a> · <a href="#map">Map</a></div>
  </div>
  <div class="main">
    <div class="post">
      <h2>Day 1: The lights return</h2>
      <p>The first lanterns flickered back to life near the river.</p>
    </div>
    <div class="post">
      <h2>Day 2: Paths reopen</h2>
      <p>Two trails north of the gate are walkable again.</p>
    </div>
  </div>
  <div class="footer"><p>Written by the forest rangers</p></div>`),
        },
        checks: [
          check.exists('header', 'A <header> landmark', 'header'),
          check.exists('nav', 'A <nav> with the links', 'nav a', 2),
          check.exists('main', 'Exactly one <main>', 'main', 1, 1),
          check.exists('article', 'Each entry is an <article>', 'main article', 2),
          check.exists('footer', 'A <footer> landmark', 'footer'),
          check.absent('no-divs', 'No anonymous div.header / div.nav / div.main / div.footer / div.post left', 'div.header, div.nav, div.main, div.footer, div.post'),
          check.headings(),
        ],
        hints: [
          'Every div in this page has a semantic element that describes it better.',
          'Swap the tag names but keep the content. Remember to change the closing tags too.',
          '<header> <h1>Grove Journal</h1> <nav>…links…</nav> </header> <main> <article> <h2>…</h2> <p>…</p> </article> … </main>',
        ],
        solution: {
          html: page('Grove Journal', `  <header>
    <h1>Grove Journal</h1>
    <nav><a href="#log">Log</a> · <a href="#map">Map</a></nav>
  </header>
  <main>
    <article>
      <h2>Day 1: The lights return</h2>
      <p>The first lanterns flickered back to life near the river.</p>
    </article>
    <article>
      <h2>Day 2: Paths reopen</h2>
      <p>Two trails north of the gate are walkable again.</p>
    </article>
  </main>
  <footer><p>Written by the forest rangers</p></footer>`),
        },
        explanation: 'The page looks identical, but now it has meaning: assistive technology announces "banner", "navigation", "main" and "content info" landmarks, and each article stands on its own. Semantic HTML costs nothing and helps everyone.',
      }),
    ],
  },
  {
    missionId: 'forest-semantic-2',
    steps: [
      concept('How a screen reader travels', md(
        'Screen readers turn the page into speech or braille. Their users often navigate by **headings**, by **links** and by **landmarks**.',
        '- **Alt text:** describe what an image *shows* or *does*. If it is purely decorative, use an empty `alt=""` so it is skipped.',
        '- **Link text:** "click here" means nothing when links are read as a list. Say where the link goes: "Read the accessibility guide".',
        '- **Heading levels:** skipping from `<h1>` to `<h4>` makes the outline confusing.',
      )),
      code({
        title: 'Debug: the silent reader',
        instructions: md(
          'A traveller using a screen reader is stuck on this field guide. Find and fix every barrier:',
          '- Images with no `alt` (one image is only a decorative divider).',
          '- A link whose text is "click here".',
          '- Headings that skip levels, and a second `<h1>`.',
        ),
        starter: {
          html: page('Ranger Field Guide', `  <header><h1>Ranger Field Guide</h1></header>
  <main>
    <h4>Glowcaps</h4>
    <img src="assets/glowcap.svg">
    <p>Glowcaps light up when someone walks nearby. To learn more, <a href="https://developer.mozilla.org/en-US/docs/Web/Accessibility">click here</a>.</p>
    <img src="assets/divider.svg">
    <h1>Night moths</h1>
    <img src="assets/moth.svg">
    <p>Night moths always fly towards the brightest signal.</p>
  </main>`),
        },
        checks: [
          check.exists('imgs', 'Keep all three images', 'img', 3),
          check.alt('Every image has alt (decorative ones use alt="")'),
          check.exists('meaningful-alt', 'At least two images have a real description', 'img[alt]:not([alt=""])', 2),
          check.headings(),
          check.source('link-text', 'No vague link text like "click here" or "read more"', 'html', '>\\s*(click here|here|read more|more)\\s*</a>', { flags: 'i', negate: true }),
          check.exists('link', 'Keep the link to the accessibility guide', 'a[href*="Accessibility"]'),
        ],
        hints: [
          'There are three kinds of barrier: images, link text and heading levels.',
          'Give the two creature images real descriptions and the divider alt="". Both creature names are sections under the h1, so they should be h2.',
          'Rewrite the link as <a href="…">read MDN\'s accessibility guide</a> and change <h4> and the second <h1> to <h2>.',
        ],
        solution: {
          html: page('Ranger Field Guide', `  <header><h1>Ranger Field Guide</h1></header>
  <main>
    <h2>Glowcaps</h2>
    <img src="assets/glowcap.svg" alt="A cluster of mushrooms glowing soft green">
    <p>Glowcaps light up when someone walks nearby. To learn more, <a href="https://developer.mozilla.org/en-US/docs/Web/Accessibility">read MDN's accessibility guide</a>.</p>
    <img src="assets/divider.svg" alt="">
    <h2>Night moths</h2>
    <img src="assets/moth.svg" alt="A pale moth with cyan wing markings">
    <p>Night moths always fly towards the brightest signal.</p>
  </main>`),
        },
        explanation: 'Each fix removes a real barrier: descriptive alt text replaces "image, image, image", the decorative divider is now silent, the link makes sense out of context, and the heading outline matches the page structure.',
      }),
    ],
  },
  {
    missionId: 'forest-semantic-3',
    steps: [
      concept('Lists or tables?', md(
        'Use a **list** (`<ul>`, `<ol>`) for a sequence of similar items. Use a **table** only for **data with rows and columns**, never for page layout.',
        '',
        'An accessible table has:',
        '- a `<caption>` that names it,',
        '- a header row in `<thead>` using `<th scope="col">`,',
        '- body rows in `<tbody>`, optionally with `<th scope="row">` for the first cell.',
        '',
        '`scope` tells a screen reader which header belongs to each cell, so it can say "Quantity: 12" instead of just "12".',
      ), { language: 'html', code: '<table>\n  <caption>Lantern stock</caption>\n  <thead>\n    <tr><th scope="col">Item</th><th scope="col">Quantity</th></tr>\n  </thead>\n  <tbody>\n    <tr><th scope="row">Oil</th><td>12</td></tr>\n  </tbody>\n</table>' }),
      quiz('List or table?', [
        q('s3-q1', 'Steps of a recipe in order. What fits best?', ['<ol>', '<table>', '<ul>', 'A row of <div>s'], 0,
          'Ordered steps are an ordered list. There are no columns of data.'),
        q('s3-q2', 'Supplies with item, quantity and location. What fits best?', ['<ul>', '<table>', '<p> with commas', '<nav>'], 1,
          'Each item has several values in the same categories: rows and columns, so a table.'),
      ]),
      code({
        title: 'Build the rangers\' ledger',
        instructions: md(
          'The supply ledger is a pile of paragraphs. Turn it into an accessible **table**:',
          '- Add a `<caption>`.',
          '- A `<thead>` row with three column headers (`<th scope="col">`): Item, Quantity, Location.',
          '- A `<tbody>` with one row per item (at least three).',
        ),
        starter: {
          html: page('Ranger Supplies', `  <main>
    <h1>Ranger Supplies</h1>
    <!-- Turn this into an accessible table -->
    <p>Item - Quantity - Location</p>
    <p>Lantern oil - 12 - North cache</p>
    <p>Rope - 4 - River station</p>
    <p>Trail maps - 30 - Gate house</p>
  </main>`),
        },
        checks: [
          check.exists('table', 'A <table>', 'table', 1),
          check.text('caption', 'The table has a <caption>', 'table caption', '\\S'),
          check.exists('col-headers', 'Three column headers with scope="col" in <thead>', 'thead th[scope="col"]', 3),
          check.exists('rows', 'At least three data rows in <tbody>', 'tbody tr', 3),
          check.absent('no-dash-rows', 'The old dash-separated paragraphs are gone', 'main > p'),
        ],
        hints: [
          'You need table → caption, thead and tbody → tr → th/td.',
          'The first <p> becomes the header row; each other <p> becomes a <tr> in <tbody>.',
          '<thead><tr><th scope="col">Item</th><th scope="col">Quantity</th><th scope="col">Location</th></tr></thead>',
        ],
        solution: {
          html: page('Ranger Supplies', `  <main>
    <h1>Ranger Supplies</h1>
    <table>
      <caption>Supplies by cache, updated at dawn</caption>
      <thead>
        <tr><th scope="col">Item</th><th scope="col">Quantity</th><th scope="col">Location</th></tr>
      </thead>
      <tbody>
        <tr><th scope="row">Lantern oil</th><td>12</td><td>North cache</td></tr>
        <tr><th scope="row">Rope</th><td>4</td><td>River station</td></tr>
        <tr><th scope="row">Trail maps</th><td>30</td><td>Gate house</td></tr>
      </tbody>
    </table>
  </main>`),
        },
        explanation: 'Now the data has real structure. Screen readers can announce headers with each cell, the caption names the table, and CSS can style rows and columns precisely.',
      }),
    ],
  },

  // ───────────────────────── Form Clearing ─────────────────────────
  {
    missionId: 'forest-forms-1',
    steps: [
      concept('Forms that work for everyone', md(
        'Every input needs a **label**. Connect them with `for` and `id`, or wrap the input inside the label. Clicking the label then focuses the input, and screen readers read it aloud.',
        '',
        'Choose the right **type**: `email`, `tel`, `number`, `date`, `password`… Phones show the right keyboard, and browsers can check the format.',
        '',
        'Group related options (like a set of radio buttons) in a `<fieldset>` with a `<legend>` that asks the question.',
      ), { language: 'html', code: '<label for="email">Email</label>\n<input id="email" name="email" type="email" autocomplete="email">\n\n<fieldset>\n  <legend>Preferred patrol</legend>\n  <label><input type="radio" name="patrol" value="day"> Day</label>\n  <label><input type="radio" name="patrol" value="night"> Night</label>\n</fieldset>' }),
      code({
        title: 'Build the ranger registry',
        instructions: md(
          'Build the sign-up form for new rangers:',
          '- Label the name and email fields, and give email the right `type`.',
          '- Add a `<fieldset>` with a `<legend>` and at least two radio options for the preferred patrol.',
          '- Add a labelled `<select>` for the home region.',
          '- Finish with a submit button.',
          '',
          'The preview does not send the form anywhere: submitting is disabled in the sandbox.',
        ),
        starter: {
          html: page('Ranger Registry', `  <main>
    <h1>Ranger Registry</h1>
    <form>
      Name <input type="text" name="name">
      Email <input type="text" name="email">
      <!-- Add: a fieldset + legend with radio options for the preferred patrol -->
      <!-- Add: a labelled select for home region -->
      <!-- Add: a submit button -->
    </form>
  </main>`),
        },
        checks: [
          check.labels(),
          check.exists('email', 'The email field uses type="email"', 'form input[type="email"]'),
          check.text('legend', 'A fieldset with a legend', 'form fieldset legend', '\\S'),
          check.exists('radios', 'At least two radio options in the fieldset', 'fieldset input[type="radio"]', 2),
          check.exists('select', 'A select for home region', 'form select option', 2),
          check.exists('submit', 'A submit button', 'form button:not([type]), form button[type="submit"], form input[type="submit"]'),
        ],
        hints: [
          'Start by wrapping "Name" and "Email" in <label> elements linked to their inputs.',
          'Use <label for="email"> with <input id="email" type="email">. Radios that belong together share the same name.',
          '<label for="region">Home region</label> <select id="region" name="region"> <option>North Canopy</option> <option>River Delta</option> </select> <button type="submit">Register</button>',
        ],
        solution: {
          html: page('Ranger Registry', `  <main>
    <h1>Ranger Registry</h1>
    <form>
      <label for="name">Name</label>
      <input id="name" type="text" name="name" autocomplete="name">
      <label for="email">Email</label>
      <input id="email" type="email" name="email" autocomplete="email">
      <fieldset>
        <legend>Preferred patrol</legend>
        <label><input type="radio" name="patrol" value="day"> Day</label>
        <label><input type="radio" name="patrol" value="night"> Night</label>
      </fieldset>
      <label for="region">Home region</label>
      <select id="region" name="region">
        <option>North Canopy</option>
        <option>River Delta</option>
        <option>Ember Ridge</option>
      </select>
      <button type="submit">Register</button>
    </form>
  </main>`),
        },
        explanation: 'Every control now has an accessible name, the email field gets an email keyboard and format check, and the radio group is announced with its question. These are the basics of every good form.',
      }),
    ],
  },
  {
    missionId: 'forest-forms-2',
    steps: [
      concept('Built-in validation', md(
        'HTML can check input before it is sent, with no JavaScript:',
        '- `required`: the field must not be empty.',
        '- `type="email"`, `type="url"`, `type="number"`: the value must match the type.',
        '- `min` / `max` for numbers and dates, `minlength` / `maxlength` for text.',
        '- `pattern`: a regular expression the value must match.',
        '',
        'Tell people the rules **before** they make a mistake: put a hint next to the field and connect it with `aria-describedby="hint-id"` so screen readers read it too.',
        '',
        '**Important:** browser validation helps users, but it is not security. Anyone can bypass it, so servers must always validate again. You will do that in Backend Underground.',
      )),
      code({
        title: 'Debug: guarded gates',
        instructions: md(
          'The registry accepts anything. Add native validation:',
          '- `#ranger-name` must be **required**.',
          '- `#ranger-email` must be an email address (and required).',
          '- `#ranger-age` must be a number from **16 to 99**.',
          '- `#ranger-code` must match two capital letters, a dash and four digits (like `FR-2048`). Use `pattern`, and connect the existing hint paragraph with `aria-describedby`.',
        ),
        starter: {
          html: page('Ranger Registry', `  <main>
    <h1>Ranger Registry</h1>
    <form>
      <label for="ranger-name">Name</label>
      <input id="ranger-name" name="name">
      <label for="ranger-email">Email</label>
      <input id="ranger-email" name="email">
      <label for="ranger-age">Age</label>
      <input id="ranger-age" name="age">
      <label for="ranger-code">Ranger code</label>
      <input id="ranger-code" name="code">
      <p id="code-hint">Format: two capital letters, a dash and four digits, e.g. FR-2048.</p>
      <button type="submit">Register</button>
    </form>
  </main>`),
        },
        checks: [
          check.labels(),
          check.attr('name-required', 'Name is required', '#ranger-name', 'required'),
          check.attr('email-type', 'Email uses type="email"', '#ranger-email', 'type', '^email$'),
          check.attr('email-required', 'Email is required', '#ranger-email', 'required'),
          check.attr('age-type', 'Age uses type="number"', '#ranger-age', 'type', '^number$'),
          check.attr('age-min', 'Age has min="16"', '#ranger-age', 'min', '^16$'),
          check.attr('age-max', 'Age has max="99"', '#ranger-age', 'max', '^99$'),
          check.attr('code-pattern', 'Ranger code has a pattern', '#ranger-code', 'pattern', '\\S'),
          check.attr('code-hint', 'Ranger code is described by #code-hint', '#ranger-code', 'aria-describedby', '(^|\\s)code-hint(\\s|$)'),
        ],
        hints: [
          'Each field needs one or two attributes. Nothing else in the page has to change.',
          'Use required, type="email", type="number" with min/max, and pattern on the code. aria-describedby takes the id of the hint.',
          '<input id="ranger-code" name="code" pattern="[A-Z]{2}-[0-9]{4}" aria-describedby="code-hint" required>',
        ],
        solution: {
          html: page('Ranger Registry', `  <main>
    <h1>Ranger Registry</h1>
    <form>
      <label for="ranger-name">Name</label>
      <input id="ranger-name" name="name" autocomplete="name" required>
      <label for="ranger-email">Email</label>
      <input id="ranger-email" name="email" type="email" autocomplete="email" required>
      <label for="ranger-age">Age</label>
      <input id="ranger-age" name="age" type="number" min="16" max="99">
      <label for="ranger-code">Ranger code</label>
      <input id="ranger-code" name="code" pattern="[A-Z]{2}-[0-9]{4}" aria-describedby="code-hint" required>
      <p id="code-hint">Format: two capital letters, a dash and four digits, e.g. FR-2048.</p>
      <button type="submit">Register</button>
    </form>
  </main>`),
        },
        explanation: 'The browser now blocks empty, malformed and out-of-range values and explains why, and the format hint is read with the field. Remember: this is for user experience. The server must validate again.',
      }),
    ],
  },
]
