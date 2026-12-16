import { page } from '../builders'

/** Shared stylesheet and page shell for JavaScript City missions. */
export const cityCss = `*, *::before, *::after { box-sizing: border-box; }

body {
  margin: 0;
  padding: 24px;
  background: #0a0c18;
  color: #e8ecff;
  font-family: system-ui, sans-serif;
  line-height: 1.5;
}

button, input {
  font: inherit;
}

button {
  padding: 8px 16px;
  border: 1px solid #985eff;
  border-radius: 8px;
  background: #1b2540;
  color: #e8ecff;
  cursor: pointer;
}

input {
  padding: 8px 12px;
  border: 1px solid #3a4670;
  border-radius: 8px;
  background: #10172b;
  color: #e8ecff;
}

ul {
  padding-left: 20px;
}
`

/** A City page whose script.js loads deferred from the head. */
export const cityPage = (title: string, body: string) =>
  page(title, body, { css: true, head: '  <script src="script.js" defer></script>' })
