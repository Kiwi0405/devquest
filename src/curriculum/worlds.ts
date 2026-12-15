import type { Chapter, MissionOutline, World } from './types'

/**
 * The DevQuest roadmap: six worlds in prerequisite order, modelled on roadmap.sh's
 * frontend/backend paths. Intro WordPress/Elementor is skipped on purpose (the learner
 * already knows them); WordPress appears only as a security specialisation in World 05.
 */

const m = (id: string, title: string, kind: MissionOutline['kind'], difficulty: MissionOutline['difficulty'], xp: number, story: string, objectives: string[]): MissionOutline =>
  ({ id, title, kind, difficulty, xp, story, objectives })

const ch = (id: string, title: string, summary: string, topics: string[], missions: MissionOutline[] = []): Chapter =>
  ({ id, title, summary, topics, missions })

export const WORLDS: readonly World[] = [
  {
    id: 'forest', order: 1, name: 'Foundation Forest', environment: 'A bioluminescent digital forest',
    tagline: 'Every great build starts at the roots.',
    story: 'Deep in the glowing forest, the oldest structures of the web are overgrown and broken. Learn the language of the trees (HTML and CSS) and restore the paths.',
    accent: '#a3ff66', accent2: '#00e5ff',
    chapters: [
      ch('forest-roots', 'Roots of the Web', 'How browsers turn text into pages, and the anatomy of an HTML document.', ['Browser fundamentals', 'HTML5 document', 'Elements & attributes'], [
        m('forest-roots-1', 'Signal in the Soil', 'lesson', 'beginner', 50, 'A dead terminal sits at the forest gate. Wake it by writing your first valid HTML document.', ['Explain what a browser does with HTML', 'Write a valid HTML5 skeleton', 'Use head, title and body correctly']),
        m('forest-roots-2', 'Tags and Their Traits', 'challenge', 'beginner', 75, 'The waystones are blank. Carve headings, paragraphs and links with the right attributes.', ['Nest elements correctly', 'Use attributes like href, src, alt, lang', 'Spot unclosed or misnested tags']),
        m('forest-roots-3', 'The Request Path', 'quiz', 'beginner', 40, 'The forest spirits test what happens between typing a URL and seeing a page.', ['Describe request → response → parse → render', 'Name the roles of HTML, CSS and JS']),
      ]),
      ch('forest-semantic', 'Semantic Grove', 'Meaningful structure that machines and screen readers understand.', ['Semantic HTML', 'Landmarks', 'Lists, tables, media', 'Accessibility basics'], [
        m('forest-semantic-1', 'Name Every Branch', 'lesson', 'beginner', 50, 'A page of anonymous divs has lost its way. Give each region its true semantic name.', ['Use header, nav, main, article, section, footer', 'Build a logical heading outline']),
        m('forest-semantic-2', 'The Silent Reader', 'debug', 'beginner', 80, 'A screen-reader traveller is stuck. Fix missing alt text, link names and heading jumps.', ['Write meaningful alt text', 'Fix heading order', 'Make link text descriptive']),
        m('forest-semantic-3', 'Ledger of Leaves', 'challenge', 'intermediate', 90, 'The rangers need their supply ledger as a proper, accessible data table.', ['Build tables with caption, thead, th scope', 'Choose list vs table correctly']),
      ]),
      ch('forest-forms', 'Form Clearing', 'Collecting input that works for everyone.', ['Forms & inputs', 'Labels', 'Built-in validation'], [
        m('forest-forms-1', 'The Ranger Registry', 'challenge', 'beginner', 80, 'Build the sign-up form for new forest rangers.', ['Pair every input with a label', 'Pick the right input types', 'Group related fields with fieldset']),
        m('forest-forms-2', 'Guarded Gates', 'debug', 'intermediate', 90, 'The registry accepts nonsense. Add native validation that guides people to fix mistakes.', ['Use required, pattern, min/max, type', 'Write helpful error hints']),
      ]),
      ch('forest-style', 'Style Canopy', 'The cascade, selectors and the art of specificity.', ['CSS fundamentals', 'Selectors', 'Specificity & cascade', 'Colour, units, typography'], [
        m('forest-style-1', 'Paint the Canopy', 'lesson', 'beginner', 50, 'The canopy is grey. Bring it to life with colour, type and spacing.', ['Link a stylesheet', 'Use colour, font and unit values', 'Understand inheritance']),
        m('forest-style-2', 'Specificity Duel', 'quiz', 'intermediate', 60, 'Two rules fight over one leaf. Predict which wins, and why.', ['Calculate specificity', 'Explain cascade order and !important']),
        m('forest-style-3', 'The Stubborn Style', 'debug', 'intermediate', 90, 'A style refuses to apply. Trace the cascade and fix it without !important.', ['Use DevTools to inspect computed styles', 'Resolve conflicts with better selectors']),
      ]),
      ch('forest-box', 'Box Hollow', 'Every element is a box. Control it.', ['Box model', 'Display', 'Positioning'], [
        m('forest-box-1', 'Measure the Hollow', 'lesson', 'beginner', 50, 'The hollow\'s rooms keep overflowing. Learn how content, padding, border and margin add up.', ['Explain the box model', 'Use box-sizing: border-box']),
        m('forest-box-2', 'Lanterns in Place', 'challenge', 'intermediate', 90, 'Hang the lanterns exactly: a sticky header, a badge in a corner, a centred dialog.', ['Use relative, absolute, fixed and sticky', 'Manage stacking with z-index']),
      ]),
      ch('forest-flex', 'Flex Falls', 'One-dimensional layout with Flexbox.', ['Flexbox'], [
        m('forest-flex-1', 'Ride the Current', 'lesson', 'beginner', 60, 'The stepping stones drift apart. Align them along the current with Flexbox.', ['Use justify-content, align-items, gap', 'Control growth with flex-grow/shrink/basis']),
        m('forest-flex-2', 'Navigation Rapids', 'challenge', 'intermediate', 100, 'Build a navigation bar that wraps gracefully on small screens.', ['Build a responsive flex nav', 'Handle wrapping and ordering']),
      ]),
      ch('forest-grid', 'Grid Glade', 'Two-dimensional layout with CSS Grid.', ['CSS Grid'], [
        m('forest-grid-1', 'Plant the Grid', 'lesson', 'intermediate', 60, 'The glade needs order: rows and columns of gardens.', ['Define tracks with fr, minmax, repeat', 'Place items by line and area']),
        m('forest-grid-2', 'The Living Gallery', 'challenge', 'intermediate', 110, 'Build an auto-filling photo gallery that adapts to any width.', ['Use auto-fit/auto-fill with minmax', 'Combine grid and flex appropriately']),
      ]),
      ch('forest-responsive', 'Responsive Ridge', 'Layouts that work on every screen and for every person.', ['Responsive design', 'Media queries', 'Accessibility'], [
        m('forest-responsive-1', 'Mobile First Ascent', 'lesson', 'intermediate', 70, 'Climb the ridge from the smallest screen up.', ['Write mobile-first media queries', 'Use responsive images and fluid type']),
        m('forest-responsive-2', 'Contrast and Focus', 'debug', 'intermediate', 100, 'At dusk the trail markers vanish. Fix contrast, focus visibility and motion settings.', ['Meet WCAG AA contrast', 'Make focus visible', 'Respect prefers-reduced-motion']),
      ]),
    ],
    boss: {
      id: 'forest-boss', name: 'Thornroot Warden', title: 'Guardian of the Old Grove', xp: 500,
      description: 'An ancient guardian grown from tangled markup and broken styles. It only yields to a site built right.',
      challenge: 'Build a complete, accessible, responsive multi-section website using only HTML and CSS, passing automated layout, semantics and accessibility checks.',
    },
  },
  {
    id: 'city', order: 2, name: 'JavaScript City', environment: 'A neon cyberpunk metropolis',
    tagline: 'Make the city move.',
    story: 'The city runs on logic and light, but its systems are glitching. Learn JavaScript to control the signals, data and events that keep it alive.',
    accent: '#ff4fd8', accent2: '#985eff',
    chapters: [
      ch('city-syntax', 'Syntax Streets', 'Values, variables and the language basics.', ['Variables & data types', 'Operators', 'Type coercion']),
      ch('city-logic', 'Logic Junction', 'Decisions and repetition.', ['Conditions', 'Loops']),
      ch('city-functions', 'Function Factory', 'Reusable logic and how scope works.', ['Functions', 'Scope', 'Closures']),
      ch('city-data', 'Data District', 'Working with structured data and modern syntax.', ['Arrays & objects', 'Array methods', 'ES6+ (destructuring, spread, modules)']),
      ch('city-dom', 'DOM Tower', 'Changing pages with code.', ['DOM manipulation', 'Events & listeners', 'Event delegation']),
      ch('city-async', 'Async Avenue', 'Waiting well: timers, promises and the network.', ['Promises', 'Async/await', 'Fetch API', 'Error handling']),
      ch('city-storage', 'Storage Vaults', 'Remembering things in the browser.', ['localStorage & sessionStorage', 'JSON']),
    ],
    boss: { id: 'city-boss', name: 'Rogue Signal', title: 'The City\'s Corrupted Core', xp: 600, description: 'A runaway process hijacking the city grid.', challenge: 'Build an interactive JavaScript application with DOM events, fetched data, error handling and persisted state.' },
  },
  {
    id: 'kingdom', order: 3, name: 'Framework Kingdom', environment: 'A floating high-tech kingdom',
    tagline: 'Build with components. Rule with types.',
    story: 'Crystal citadels float above the clouds, each built from reusable components. Master React and TypeScript to earn your place among the architects.',
    accent: '#477bff', accent2: '#00e5ff',
    chapters: [
      ch('kingdom-tooling', 'Vite Gate', 'Modern tooling: modules, packages and dev servers.', ['npm & modules', 'Vite']),
      ch('kingdom-components', 'Component Citadel', 'Thinking in components.', ['React components', 'JSX', 'Props']),
      ch('kingdom-state', 'State Sanctum', 'Interactive UIs with state and effects.', ['State', 'Events', 'useState & useEffect']),
      ch('kingdom-hooks', 'Hook Spire', 'Sharing logic with hooks and context.', ['Custom hooks', 'useRef & useMemo', 'Context']),
      ch('kingdom-routing', 'Router Roads', 'Multi-page apps and forms.', ['Routing', 'Forms']),
      ch('kingdom-types', 'Type Forge', 'Safer code with TypeScript.', ['TypeScript', 'Typing React']),
      ch('kingdom-architecture', 'Architecture Hall', 'Structuring apps that grow.', ['State management', 'Component architecture']),
      ch('kingdom-testing', 'Test Grounds', 'Proving your code works.', ['Testing fundamentals', 'Vitest & Testing Library']),
    ],
    boss: { id: 'kingdom-boss', name: 'Component Colossus', title: 'Titan of Tangled State', xp: 700, description: 'A towering construct of duplicated state and prop chains.', challenge: 'Build a complete React + TypeScript application with routing, forms, shared state and tests.' },
  },
  {
    id: 'underground', order: 4, name: 'Backend Underground', environment: 'A subterranean server megastructure',
    tagline: 'Power everything from below.',
    story: 'Beneath the surface, endless server halls hum in the dark. Here you learn to build the APIs and databases every app depends on.',
    accent: '#ffaa48', accent2: '#00e5ff',
    chapters: [
      ch('underground-node', 'Node Core', 'JavaScript on the server.', ['Node.js', 'Modules & npm']),
      ch('underground-http', 'HTTP Tunnels', 'How clients and servers talk.', ['HTTP', 'Methods & status codes', 'JSON']),
      ch('underground-express', 'Express Engine', 'Building servers with Express.', ['Express.js', 'Routing', 'Middleware']),
      ch('underground-rest', 'REST Relay', 'Designing and consuming APIs.', ['REST APIs', 'API integration']),
      ch('underground-sql', 'SQL Depths', 'Relational data with PostgreSQL.', ['SQL', 'PostgreSQL', 'Relationships']),
      ch('underground-mongo', 'Document Caverns', 'Document databases.', ['MongoDB fundamentals']),
      ch('underground-auth', 'Identity Gate', 'Knowing who users are and what they may do.', ['Authentication', 'Authorization']),
    ],
    boss: { id: 'underground-boss', name: 'Data Leviathan', title: 'Devourer of Unindexed Tables', xp: 800, description: 'A beast that feeds on slow queries and open endpoints.', challenge: 'Build a working backend with REST endpoints, PostgreSQL, authentication and authorization.' },
  },
  {
    id: 'cyber', order: 5, name: 'Cyber Defense HQ', environment: 'A futuristic security operations center',
    tagline: 'Think like an attacker. Defend like a pro.',
    story: 'Alarms flash across the operations floor. Every mission here uses isolated, deliberately vulnerable training apps. You learn to find flaws, fix them and prevent them.',
    accent: '#ff4b64', accent2: '#985eff',
    chapters: [
      ch('cyber-briefing', 'Threat Briefing', 'How web apps get attacked.', ['Web security fundamentals', 'OWASP Top 10']),
      ch('cyber-injection', 'Injection Lab', 'Untrusted input and how to tame it.', ['Cross-Site Scripting', 'SQL Injection', 'Input validation']),
      ch('cyber-session', 'Session Shield', 'Protecting logged-in users.', ['CSRF', 'Session management', 'Secure cookies']),
      ch('cyber-identity', 'Identity Vault', 'Credentials and access control.', ['Authentication security', 'Password hashing', 'Authorization security']),
      ch('cyber-transport', 'Transport Tower', 'Securing the browser–server channel.', ['HTTPS & TLS', 'CORS', 'Content Security Policy', 'Security headers', 'API security']),
      ch('cyber-supply', 'Supply Chain Watch', 'Secrets, dependencies and secure habits.', ['Environment variables', 'Dependency vulnerabilities', 'Secure coding']),
      ch('cyber-recovery', 'Recovery Bay', 'When things go wrong, and WordPress hardening.', ['Backup & recovery', 'WordPress security specialisation']),
    ],
    boss: { id: 'cyber-boss', name: 'Breach Phantom', title: 'Ghost in the Stack', xp: 900, description: 'An intruder hiding in a deliberately vulnerable training app.', challenge: 'Investigate an isolated vulnerable training application, report each flaw, and patch it securely.' },
  },
  {
    id: 'galaxy', order: 6, name: 'Deployment Galaxy', environment: 'An orbital launch station',
    tagline: 'Ship it to the stars.',
    story: 'Code that never ships helps no one. In orbit you learn the tools professionals use to version, test, deploy and watch their apps in production.',
    accent: '#00e5ff', accent2: '#985eff',
    chapters: [
      ch('galaxy-cli', 'Command Deck', 'Working fluently in a terminal.', ['Command-line fundamentals']),
      ch('galaxy-git', 'Version Nebula', 'Tracking every change.', ['Git', 'Branching & merging']),
      ch('galaxy-github', 'GitHub Station', 'Collaboration in the open.', ['GitHub', 'Pull requests']),
      ch('galaxy-config', 'Config Orbit', 'One codebase, many environments.', ['Environment configuration']),
      ch('galaxy-ci', 'Pipeline Belt', 'Automated checks and releases.', ['CI/CD']),
      ch('galaxy-launch', 'Launch Bay', 'Putting apps on the internet.', ['Hosting', 'Deployment', 'Domains & DNS']),
      ch('galaxy-observatory', 'Observatory', 'Keeping production healthy.', ['Performance optimisation', 'Monitoring & logging', 'Production debugging']),
    ],
    boss: { id: 'galaxy-boss', name: 'Launch Sentinel', title: 'Keeper of the Final Gate', xp: 1000, description: 'It lets nothing into orbit that is untested, insecure or unmonitored.', challenge: 'Build, secure and deploy a complete full-stack web application with CI, monitoring and a custom domain.' },
  },
]

export const WORLD_BY_ID = Object.fromEntries(WORLDS.map((w) => [w.id, w])) as Record<World['id'], World>

export function getWorld(id: string | undefined): World | undefined {
  return WORLDS.find((w) => w.id === id)
}

export function allMissions(world: World): MissionOutline[] {
  return world.chapters.flatMap((c) => c.missions)
}
