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
      ch('city-syntax', 'Syntax Streets', 'Values, variables and the language basics.', ['Variables & data types', 'Operators', 'Type coercion'], [
        m('city-syntax-1', 'Boot the Terminal', 'lesson', 'beginner', 50, 'A dead terminal blinks at the city gate. Give it a name, a population and a pulse.', ['Declare variables with const and let', 'Use strings, numbers and booleans', 'Log messages with template literals']),
        m('city-syntax-2', 'Coercion Crossing', 'quiz', 'beginner', 50, 'At the crossing, values change type when you least expect it. Predict what the signals will say.', ['Predict + and - with mixed types', 'Prefer === over ==', 'Spot truthy and falsy values']),
        m('city-syntax-3', 'Fare Calculator', 'challenge', 'beginner', 80, 'The transit gates overcharge every rider. Fix the fare maths before the riot.', ['Convert text to numbers explicitly', 'Calculate in whole cents', 'Format money for display']),
      ]),
      ch('city-logic', 'Logic Junction', 'Decisions and repetition.', ['Conditions', 'Loops'], [
        m('city-logic-1', 'Signal Switch', 'lesson', 'beginner', 60, 'The junction\'s traffic lights are guessing. Teach them to decide.', ['Write if / else if / else chains', 'Order conditions so overrides come first', 'Return a safe default']),
        m('city-logic-2', 'Endless Loop Alarm', 'debug', 'beginner', 90, 'The station announcer is stuck in a loop and the countdown never ends. Break the spell.', ['Fix an infinite loop', 'Fix an off-by-one error', 'Iterate with for…of']),
      ]),
      ch('city-functions', 'Function Factory', 'Reusable logic and how scope works.', ['Functions', 'Scope', 'Closures'], [
        m('city-functions-1', 'Function Factory', 'lesson', 'beginner', 60, 'The factory\'s machines need instructions they can reuse. Package the logic.', ['Write functions that return values', 'Use arrow functions and default parameters', 'Compose small functions']),
        m('city-functions-2', 'Closure Counter', 'challenge', 'intermediate', 100, 'Every turnstile shows the same number. Give each one a private memory.', ['Explain block scope', 'Create private state with a closure', 'Return an object of methods']),
      ]),
      ch('city-data', 'Data District', 'Working with structured data and modern syntax.', ['Arrays & objects', 'Array methods', 'ES6+ (destructuring, spread, modules)'], [
        m('city-data-1', 'Departure Data', 'lesson', 'beginner', 60, 'The departures feed is raw data. Shape it into answers.', ['Read arrays of objects', 'Use map, filter, find and some', 'Destructure values']),
        m('city-data-2', 'Ridership Report', 'challenge', 'intermediate', 110, 'City Hall wants numbers by morning, and the old report scrambles its own data.', ['Fold data with reduce', 'Sort a copy, not the original', 'Write a pure function']),
      ]),
      ch('city-dom', 'DOM Tower', 'Changing pages with code.', ['DOM manipulation', 'Events & listeners', 'Event delegation'], [
        m('city-dom-1', 'Light the Tower', 'lesson', 'beginner', 60, 'The tower\'s board is dark. Build its lights from data.', ['Select elements', 'Create and append elements', 'Use textContent and classList safely']),
        m('city-dom-2', 'Switchboard', 'challenge', 'intermediate', 110, 'The grid\'s switchboard is dead to the touch. Wire every control.', ['Handle click and submit events', 'Prevent the default form reload', 'Keep state and the page in sync']),
        m('city-dom-3', 'Ghost Clicks', 'debug', 'intermediate', 100, 'The alert board ignores some clicks and every new alert. Exorcise the ghosts.', ['Explain event bubbling', 'Delegate events to a container', 'Use closest() to find the target']),
      ]),
      ch('city-async', 'Async Avenue', 'Waiting well: timers, promises and the network.', ['Promises', 'Async/await', 'Fetch API', 'Error handling'], [
        m('city-async-1', 'Grid Status', 'lesson', 'intermediate', 70, 'The status panel waits forever. Teach it to wait properly.', ['Explain promises and the event loop', 'Use async/await with fetch', 'Read JSON responses']),
        m('city-async-2', 'Signal Lost', 'debug', 'intermediate', 120, 'When the City API hiccups, the line monitor crashes. Make it bend, not break.', ['Check res.ok for HTTP errors', 'Catch network failures', 'Build loading, error and retry states']),
      ]),
      ch('city-storage', 'Storage Vaults', 'Remembering things in the browser.', ['localStorage & sessionStorage', 'JSON'], [
        m('city-storage-1', 'Vault Keys', 'lesson', 'intermediate', 70, 'The vault forgets every visitor. Give it a memory.', ['Save and read localStorage', 'Convert between strings and values', 'Restore state on load']),
        m('city-storage-2', 'Persistent Favourites', 'challenge', 'intermediate', 120, 'Riders star their favourite lines, and lose them on every reload.', ['Store arrays as JSON', 'Render the UI from state', 'Recover from corrupted storage']),
      ]),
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
      ch('cyber-briefing', 'Threat Briefing', 'How web apps get attacked, and how defenders read the signs.', ['Web security fundamentals', 'OWASP Top 10'], [
        m('cyber-briefing-1', 'Threat Board', 'quiz', 'beginner', 50, 'Your first shift on the operations floor. The commander wants to know you can read the threat board.', ['Explain confidentiality, integrity and availability', 'Name common OWASP Top 10 risks', 'Spot the attack surface of a web app']),
        m('cyber-briefing-2', 'Incident Triage', 'lesson', 'beginner', 70, 'The alert queue is overflowing. Write the triage script that sorts real attacks from noise.', ['Recognise injection and brute-force patterns in logs', 'Rank incidents by severity', 'Write a pure, testable detection function']),
      ]),
      ch('cyber-injection', 'Injection Lab', 'Untrusted input and how to tame it.', ['Cross-Site Scripting', 'SQL Injection', 'Input validation'], [
        m('cyber-injection-1', 'XSS Hunter', 'debug', 'intermediate', 110, 'A training message board runs any script a visitor types. Hunt the XSS holes and close them.', ['Explain how XSS runs attacker code', 'Render untrusted text with textContent', 'Allow only safe link URLs']),
        m('cyber-injection-2', 'SQL Injection Investigator', 'debug', 'intermediate', 120, 'Someone logged in as the admin without a password. Investigate the lab database and stop the injection.', ['Reproduce a SQL injection safely', 'Use parameterised queries', 'Avoid leaking database errors']),
        m('cyber-injection-3', 'Input Gatekeeper', 'challenge', 'intermediate', 110, 'The sign-up endpoint trusts whatever it is sent, even a request to become admin. Build its gatekeeper.', ['Validate on the server with an allowlist', 'Check types, lengths and formats', 'Block mass assignment']),
      ]),
      ch('cyber-session', 'Session Shield', 'Protecting logged-in users.', ['Session management', 'Secure cookies', 'CSRF'], [
        m('cyber-session-1', 'Cookie Armor', 'lesson', 'intermediate', 90, 'Session cookies are leaking to scripts and other sites. Forge them some armour.', ['Generate unguessable session ids', 'Set HttpOnly, Secure and SameSite', 'Rotate the session on login']),
        m('cyber-session-2', 'Forged Orders', 'debug', 'intermediate', 110, 'Transfers keep arriving that users never made. Find the cross-site request forgery and shut it down.', ['Explain how CSRF abuses cookies', 'Verify a CSRF token', 'Check the Origin header']),
      ]),
      ch('cyber-identity', 'Identity Vault', 'Credentials and access control.', ['Authentication security', 'Password hashing', 'Authorization security'], [
        m('cyber-identity-1', 'Authentication Guardian', 'challenge', 'advanced', 140, 'The vault stores passwords in plain text. Rebuild its login so a stolen database reveals nothing.', ['Hash passwords with a salt and a slow KDF', 'Give the same answer for unknown users and wrong passwords', 'Lock out brute-force attempts']),
        m('cyber-identity-2', 'Locked Doors', 'debug', 'intermediate', 110, 'Any user can read anyone\'s invoices by changing a number in the URL. Lock the doors.', ['Explain broken access control (IDOR)', 'Check ownership on the server', 'Deny by default and enforce roles']),
      ]),
      ch('cyber-transport', 'Transport Tower', 'Securing the browser–server channel.', ['HTTPS & TLS', 'Content Security Policy', 'Security headers', 'CORS', 'API security'], [
        m('cyber-transport-1', 'HTTPS Guardian', 'lesson', 'intermediate', 100, 'The tower still answers on plain HTTP and sends no protective headers. Raise the shields.', ['Explain what TLS protects', 'Redirect HTTP to HTTPS', 'Send HSTS, CSP and other security headers']),
        m('cyber-transport-2', 'API Defender', 'challenge', 'advanced', 140, 'Any website can call the tower\'s API with users\' cookies, as fast as it likes. Defend it.', ['Allow CORS only for trusted origins', 'Never combine a wildcard with credentials', 'Rate-limit clients']),
      ]),
      ch('cyber-supply', 'Supply Chain Watch', 'Secrets, dependencies and secure habits.', ['Environment variables', 'Dependency vulnerabilities', 'Secure coding'], [
        m('cyber-supply-1', 'Leaky Config', 'debug', 'intermediate', 100, 'A secret key was shipped to every visitor\'s browser. Plug the leak and stop it happening again.', ['Tell public config from secrets', 'Keep secrets out of frontend code', 'Expose only allowlisted variables']),
        m('cyber-supply-2', 'Dependency Audit', 'challenge', 'intermediate', 110, 'An advisory feed just landed. Find which installed packages are vulnerable and how to fix them.', ['Compare semantic versions', 'Match installed versions to advisories', 'Prioritise fixes by severity']),
      ]),
      ch('cyber-recovery', 'Recovery Bay', 'When things go wrong, and WordPress hardening.', ['Backup & recovery', 'Incident response', 'WordPress security specialisation'], [
        m('cyber-recovery-1', 'Backup Protocol', 'quiz', 'beginner', 60, 'Ransomware hit a neighbouring station. Prove your backup and recovery plan would survive it.', ['Apply the 3-2-1 backup rule', 'Explain RPO and RTO', 'Order the incident response steps']),
        m('cyber-recovery-2', 'Security Architect', 'challenge', 'advanced', 140, 'A client\'s WordPress site is wide open. Write the audit that finds every weakness and ranks the fixes.', ['Harden wp-config and the admin', 'Spot risky plugins, users and permissions', 'Produce a prioritised security report']),
      ]),
    ],
    unlockAfter: 'city',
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
