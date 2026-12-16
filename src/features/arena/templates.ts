import type { Files } from '@/curriculum/content'
import type { ProjectTemplate } from '@/data/types'

export interface TemplateInfo {
  id: ProjectTemplate
  name: string
  description: string
  files: Files
}

const doc = (title: string, body: string) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <link rel="stylesheet" href="styles.css">
  <script src="script.js" defer></script>
</head>
<body>
${body}
</body>
</html>
`

const baseCss = `*, *::before, *::after { box-sizing: border-box; }

body {
  margin: 0;
  padding: 24px;
  font-family: system-ui, sans-serif;
  background: #0b0f1c;
  color: #e8ecff;
}
`

/** Starting points for Code Arena projects. All run offline in the script sandbox. */
export const TEMPLATES: readonly TemplateInfo[] = [
  {
    id: 'blank', name: 'Blank page', description: 'An empty HTML page with styles.css and script.js linked.',
    files: { html: doc('My page', '  <h1>Hello, DevQuest</h1>'), css: baseCss, js: '' },
  },
  {
    id: 'dom', name: 'DOM starter', description: 'A button, a counter and an event listener to build on.',
    files: {
      html: doc('Counter', `  <main>
    <h1>Signal counter</h1>
    <p>Signals sent: <output id="count">0</output></p>
    <button id="send" type="button">Send signal</button>
  </main>`),
      css: `${baseCss}
button {
  padding: 10px 18px;
  border: 1px solid #985eff;
  border-radius: 10px;
  background: #1b2540;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
`,
      js: `const count = document.querySelector('#count')
let sent = 0

document.querySelector('#send').addEventListener('click', () => {
  sent++
  count.textContent = sent
  console.log('Signal', sent, 'sent')
})
`,
    },
  },
  {
    id: 'console', name: 'Console playground', description: 'Pure JavaScript with the console. Try the offline City API.',
    files: {
      html: '', css: '',
      js: `// A JavaScript playground: press Run (Ctrl+Enter) and watch the console.
const greet = (name) => \`Hello, \${name}!\`
console.log(greet('DevQuest'))

// The sandbox is offline, but the City API answers at /api/lines, /api/lines/:id, /api/status and /api/alerts.
async function main() {
  const res = await fetch('/api/lines')
  const lines = await res.json()
  console.table(lines)
}
main()
`,
    },
  },
  {
    id: 'canvas', name: 'Canvas sketch', description: 'An animated <canvas> drawing loop.',
    files: {
      html: doc('Canvas sketch', '  <canvas id="sketch" width="480" height="320" aria-label="Animated sketch"></canvas>'),
      css: `${baseCss}
canvas {
  display: block;
  max-width: 100%;
  border-radius: 12px;
  background: #05070f;
}
`,
      js: `const canvas = document.querySelector('#sketch')
const ctx = canvas.getContext('2d')
let t = 0

function frame() {
  t += 0.02
  ctx.fillStyle = 'rgba(5, 7, 15, 0.2)'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  for (let i = 0; i < 6; i++) {
    const x = canvas.width / 2 + Math.cos(t + i) * 120
    const y = canvas.height / 2 + Math.sin(t * 1.5 + i) * 80
    ctx.fillStyle = \`hsl(\${(i * 60 + t * 40) % 360}, 90%, 60%)\`
    ctx.beginPath()
    ctx.arc(x, y, 10, 0, Math.PI * 2)
    ctx.fill()
  }
  requestAnimationFrame(frame)
}
frame()
`,
    },
  },
]

export const templateFor = (id: ProjectTemplate) => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0]
