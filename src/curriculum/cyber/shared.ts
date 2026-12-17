import { page } from '../builders'

/**
 * Shared shell for Cyber Defense HQ missions. Every lab runs inside the script sandbox (no network, no storage,
 * opaque origin), so "server" code in these exercises is simulated right next to the page that calls it.
 */
export const cyberCss = `*, *::before, *::after { box-sizing: border-box; }

body {
  margin: 0;
  padding: 24px;
  background: #0b0a14;
  color: #eef0fa;
  font-family: system-ui, sans-serif;
  line-height: 1.5;
}

h1 {
  margin-top: 0;
  color: #ff8a9a;
}

button, input, textarea {
  font: inherit;
}

button {
  padding: 8px 16px;
  border: 1px solid #ff4b64;
  border-radius: 8px;
  background: #23141f;
  color: #eef0fa;
  cursor: pointer;
}

input, textarea {
  padding: 8px 12px;
  border: 1px solid #4a3a5c;
  border-radius: 8px;
  background: #141020;
  color: #eef0fa;
}

form {
  display: grid;
  gap: 8px;
  max-width: 420px;
  margin-bottom: 16px;
}

.lab-note {
  padding: 8px 12px;
  border-left: 3px solid #985eff;
  background: #151224;
  color: #c9c3dc;
  font-size: 0.9em;
}
`

/** A Cyber page whose script.js loads deferred from the head. */
export const cyberPage = (title: string, body: string) =>
  page(title, body, { css: true, head: '  <script src="script.js" defer></script>' })

/** A page for "server-side" labs: the work happens in script.js and its results show in the console. */
export const labPage = (title: string, what: string) => cyberPage(title, `  <main>
    <h1>${title}</h1>
    <p class="lab-note">Isolated training lab. ${what} Run your code and watch the console, then check the objectives.</p>
  </main>`)

/** Writes lab code and check code verbatim (backslashes kept), so regexes and escapes read as they run. */
export const js = String.raw
