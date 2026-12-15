import type { BossContent } from '../content'
import { check, md } from '../builders'

/** Thornroot Warden: a complete, accessible, responsive site built from a broken one. */
export const FOREST_BOSS: BossContent = {
  worldId: 'forest',
  briefing: md(
    'The **Thornroot Warden** has swallowed the Grove Restoration Society\'s website. Its roots are made of every mistake you have learned to fix in Foundation Forest.',
    '',
    'Rebuild the site so it is **complete, semantic, accessible and responsive**. Each check you pass strikes the Warden. Pass them all to defeat it.',
    '',
    '- A valid document: doctype, language, title and the viewport tag.',
    '- Landmarks: `header`, `nav` with at least three links, `main`, `footer`.',
    '- At least three `section`s in `main`, each with an `h2`, and a clean heading outline.',
    '- Images with alt text, and a labelled sign-up form.',
    '- Layout with Flexbox or Grid. The `.features` area must change layout between phone and desktop, and nothing may scroll sideways on a 375px phone.',
    '- Body text with a contrast of at least 4.5:1.',
    '',
    'Bosses offer **hints only**: there is no solution to reveal. You have everything you need.',
  ),
  starter: {
    html: `<html>
<head>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div class="top">
    <b class="logo">Grove Restoration Society</b>
    <span><a href="#mission">Mission</a> | <a href="#projects">Projects</a> | <a href="#join">Join</a></span>
  </div>

  <div class="wrapper">
    <font size="6">Restore the Old Grove</font>
    <img src="assets/grove.svg">
    <p>The oldest trees in the forest are tangled in broken markup. Help us bring them back.</p>

    <div id="mission">
      <h4>Our mission</h4>
      <p>We repair forest paths and keep every trail open to every traveller.</p>
    </div>

    <div id="projects" class="features">
      <div class="feature"><h4>Lantern paths</h4><p>Relighting 40 km of trails.</p></div>
      <div class="feature"><h4>Seed vault</h4><p>Saving rare moonflower seeds.</p></div>
      <div class="feature"><h4>River watch</h4><p>Keeping the glowing river clean.</p></div>
    </div>

    <div id="join">
      <h4>Join us</h4>
      Email <input type="text">
      <button>Sign up</button>
    </div>
  </div>

  <div class="bottom">© Grove Restoration Society</div>
</body>
</html>
`,
    css: `.wrapper {
  width: 1100px;
  margin: 0 auto;
}

body {
  background: #0b1410;
  color: #34503d;
  font-family: system-ui, sans-serif;
}

.feature {
  float: left;
  width: 33%;
}

.bottom {
  clear: both;
}
`,
  },
  checks: [
    check.doctype(),
    check.attr('lang', 'The page declares its language', 'html', 'lang', '^[a-zA-Z]{2,3}(-[a-zA-Z0-9]+)*$'),
    check.text('title', 'The page has a title', 'title', '\\S'),
    check.attr('viewport', 'A viewport meta tag', 'meta[name="viewport"]', 'content', 'width=device-width'),
    check.exists('header', 'A <header> landmark', 'header'),
    check.exists('nav', 'A <nav> with at least three links', 'nav a[href]', 3),
    check.exists('main', 'Exactly one <main>', 'main', 1, 1),
    check.exists('footer', 'A <footer> landmark', 'footer'),
    check.exists('sections', 'At least three sections in main, each with an h2', 'main section > h2', 3),
    check.headings(),
    check.absent('no-font', 'No obsolete <font> or <b> used for headings', 'font, b.logo'),
    check.exists('img', 'Keep the grove image', 'img'),
    check.alt('Images have alt text'),
    check.exists('form', 'A form with a labelled input', 'form label'),
    check.labels('Every form control has a label'),
    check.source('layout', 'Layout uses Flexbox or Grid', 'css', 'display\\s*:\\s*(inline-)?(flex|grid)', { flags: 'i' }),
    check.source('no-float', 'No floats for layout', 'css', 'float\\s*:\\s*(left|right)', { flags: 'i', negate: true }),
    check.responsive('responsive', '.features changes layout between phone and desktop', '.features', ['grid-template-columns', 'flex-direction', 'flex-wrap', 'display']),
    check.noOverflow('Nothing scrolls sideways on a 375px phone'),
    check.contrast('contrast', 'Main text has a contrast of at least 4.5:1', 'main p', 4.5),
  ],
  hints: [
    'Work top to bottom: fix the document skeleton first, then swap each div for its landmark, then the headings, then the CSS.',
    'The 1100px fixed width causes the sideways scroll. Use max-width instead, and lay .features out with a grid that is one column on phones and three columns in a min-width media query.',
    'Shape: <header> logo + <nav> </header> <main> <h1> … <section><h2>Our mission</h2>…</section> <section class="features"> … </section> <section><h2>Join us</h2><form><label for="email">…</label>…</form></section> </main> <footer>…</footer>',
  ],
  referenceSolution: {
    html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Grove Restoration Society</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <header class="top">
    <a class="logo" href="#">Grove Restoration Society</a>
    <nav aria-label="Main">
      <ul>
        <li><a href="#mission">Mission</a></li>
        <li><a href="#projects">Projects</a></li>
        <li><a href="#join">Join</a></li>
      </ul>
    </nav>
  </header>

  <main class="wrapper">
    <h1>Restore the Old Grove</h1>
    <img src="assets/grove.svg" alt="Ancient trees wrapped in glowing roots">
    <p>The oldest trees in the forest are tangled in broken markup. Help us bring them back.</p>

    <section id="mission">
      <h2>Our mission</h2>
      <p>We repair forest paths and keep every trail open to every traveller.</p>
    </section>

    <section id="projects">
      <h2>Projects</h2>
      <div class="features">
        <article class="feature"><h3>Lantern paths</h3><p>Relighting 40 km of trails.</p></article>
        <article class="feature"><h3>Seed vault</h3><p>Saving rare moonflower seeds.</p></article>
        <article class="feature"><h3>River watch</h3><p>Keeping the glowing river clean.</p></article>
      </div>
    </section>

    <section id="join">
      <h2>Join us</h2>
      <form class="signup">
        <label for="email">Email</label>
        <input id="email" name="email" type="email" autocomplete="email" required>
        <button type="submit">Sign up</button>
      </form>
    </section>
  </main>

  <footer class="bottom">
    <p>© Grove Restoration Society</p>
  </footer>
</body>
</html>
`,
    css: `*, *::before, *::after { box-sizing: border-box; }

body {
  margin: 0;
  background: #0b1410;
  color: #e6ffe0;
  font-family: system-ui, sans-serif;
  line-height: 1.6;
}

.top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 24px;
}

.logo { color: #a3ff66; font-weight: 700; }

.top ul {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.top a { color: #e6ffe0; }

.wrapper {
  max-width: 1100px;
  margin: 0 auto;
  padding: 0 24px;
}

img { max-width: 100%; height: auto; }

.features {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

.feature {
  background: #13261c;
  border-radius: 12px;
  padding: 16px;
}

.signup {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.bottom { padding: 24px; color: #b8d4c2; }

@media (min-width: 768px) {
  .features { grid-template-columns: repeat(3, 1fr); }
}
`,
  },
}
