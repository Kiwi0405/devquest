/**
 * Cyber Defense Center case files: one per Cyber Defense HQ mission. Each mission is presented as an incident
 * with a severity and an OWASP category, and most carry a vulnerable-vs-secure code comparison.
 * Loaded only by the lazy /cyber route.
 */
export type Severity = 'critical' | 'high' | 'medium' | 'low'

export interface Comparison {
  topic: string
  language: 'js' | 'php'
  vulnerable: string
  secure: string
  /** Why the first is exploitable and what the second changes. */
  why: string
}

export interface CyberCase {
  missionId: string
  caseId: string
  severity: Severity
  category: string
  /** The incident as it lands on the board. */
  alert: string
  comparison?: Comparison
}

export const SEVERITY_ORDER: readonly Severity[] = ['critical', 'high', 'medium', 'low']

export const CYBER_CASES: readonly CyberCase[] = [
  {
    missionId: 'cyber-briefing-1', caseId: 'INC-0501', severity: 'low', category: 'Fundamentals',
    alert: 'New analyst on shift: threat-board certification pending.',
  },
  {
    missionId: 'cyber-briefing-2', caseId: 'INC-0502', severity: 'medium', category: 'A09 Logging & monitoring failures',
    alert: 'Alert queue overflowing. No triage rules in place.',
    comparison: {
      topic: 'Detection rules',
      language: 'js',
      vulnerable: "// alerts on one exact string only\nif (query === \"' OR '1'='1\") alert('sqli')",
      secure: "// a case-insensitive pattern covers the variations attackers use\nconst SQLI = /'\\s*or\\s*'?1'?\\s*=\\s*'?1|union\\s+select|--/i\nif (SQLI.test(query)) report({ type: 'sqli', severity: 'critical' })",
      why: 'Attackers vary spacing, case and quoting. An exact match misses all of it; a pattern written as a pure, tested function catches the family of probes and ranks them.',
    },
  },
  {
    missionId: 'cyber-injection-1', caseId: 'INC-0511', severity: 'high', category: 'A03 Injection (XSS)',
    alert: 'Message board executes visitor-supplied scripts.',
    comparison: {
      topic: 'Cross-site scripting',
      language: 'js',
      vulnerable: "li.innerHTML = '<b>' + post.author + '</b>: ' + post.message",
      secure: "const b = document.createElement('b')\nb.textContent = post.author\nli.append(b, ': ' + post.message)",
      why: 'innerHTML parses the text as markup, so <img src=x onerror=…> runs code. textContent and text nodes are always plain text, whatever they contain.',
    },
  },
  {
    missionId: 'cyber-injection-2', caseId: 'INC-0512', severity: 'critical', category: 'A03 Injection (SQL)',
    alert: 'Admin login observed with no valid password.',
    comparison: {
      topic: 'SQL injection',
      language: 'js',
      vulnerable: "db.query(\"SELECT * FROM users WHERE username = '\" + name + \"' AND password = '\" + pw + \"'\")",
      secure: "db.query('SELECT * FROM users WHERE username = ? AND password = ?', [name, pw])",
      why: "Joined strings let input rewrite the query (ada' -- comments out the password check). Placeholders send values separately, so they can never become SQL.",
    },
  },
  {
    missionId: 'cyber-injection-3', caseId: 'INC-0513', severity: 'high', category: 'A04 Insecure design',
    alert: 'Sign-up endpoint accepted role: "admin" from an anonymous request.',
    comparison: {
      topic: 'Mass assignment',
      language: 'js',
      vulnerable: 'saveUser({ ...req.body })',
      secure: "const r = validateSignup(req.body)\nif (!r.ok) return { status: 422, errors: r.errors }\nsaveUser(r.value) // only username, email and age",
      why: 'Copying the whole body stores any field an attacker adds. An allowlist validator checks types and formats and builds the saved object from permitted fields only.',
    },
  },
  {
    missionId: 'cyber-session-1', caseId: 'INC-0521', severity: 'high', category: 'A07 Authentication failures',
    alert: 'Session ids are short, predictable and readable from scripts.',
    comparison: {
      topic: 'Session cookies',
      language: 'js',
      vulnerable: "const id = String(Math.floor(Math.random() * 1e6))\nreturn 'session=' + id",
      secure: "const id = toHex(crypto.getRandomValues(new Uint8Array(32)))\nreturn 'session=' + id + '; Path=/; Max-Age=3600; HttpOnly; Secure; SameSite=Lax'",
      why: 'Math.random ids can be guessed, and a cookie without HttpOnly can be stolen by any XSS. 256 random bits plus HttpOnly, Secure and SameSite fix both.',
    },
  },
  {
    missionId: 'cyber-session-2', caseId: 'INC-0522', severity: 'high', category: 'A01 Broken access control (CSRF)',
    alert: 'Transfers arriving that account holders never made.',
    comparison: {
      topic: 'Cross-site request forgery',
      language: 'js',
      vulnerable: 'const session = sessions.get(req.cookies.session)\nif (session) moveMoney(req.body)',
      secure: "if (req.method !== 'POST') return { status: 405 }\nif (req.origin !== ORIGIN) return { status: 403 }\nif (!safeEqual(req.body.csrf, session.csrfToken)) return { status: 403 }\nmoveMoney(req.body)",
      why: 'Browsers attach cookies to requests other sites trigger. A secret per-session token and an Origin check prove the request came from your own page.',
    },
  },
  {
    missionId: 'cyber-identity-1', caseId: 'INC-0531', severity: 'critical', category: 'A07 Authentication failures',
    alert: 'Vault database stores passwords in plain text.',
    comparison: {
      topic: 'Password storage',
      language: 'js',
      vulnerable: 'users.set(username, password)',
      secure: "// salted, slow hash: pbkdf2$<iterations>$<salt>$<hash>\nusers.set(username, await hashPassword(password))",
      why: 'A leaked plain-text table hands over every account (and every reused password elsewhere). A salted, slow hash makes each guess expensive and identical passwords look different.',
    },
  },
  {
    missionId: 'cyber-identity-2', caseId: 'INC-0532', severity: 'critical', category: 'A01 Broken access control (IDOR)',
    alert: 'Invoices readable by changing the number in the URL.',
    comparison: {
      topic: 'Insecure direct object reference',
      language: 'js',
      vulnerable: 'const invoice = invoices.find((i) => i.id === id)\nreturn { status: 200, body: invoice }',
      secure: "if (!invoice || (user.role !== 'admin' && invoice.ownerId !== user.id)) return { status: 404 }\nreturn { status: 200, body: invoice }",
      why: 'Being signed in is not permission. Every request must check that this user may see this object, on the server, denying by default.',
    },
  },
  {
    missionId: 'cyber-transport-1', caseId: 'INC-0541', severity: 'high', category: 'A05 Security misconfiguration',
    alert: 'Tower answering on plain HTTP with no protective headers.',
    comparison: {
      topic: 'Security headers',
      language: 'js',
      vulnerable: "{ 'X-Powered-By': 'TowerServer 2.3.1', 'Content-Security-Policy': \"default-src * 'unsafe-inline'\" }",
      secure: "{\n  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',\n  'Content-Security-Policy': \"default-src 'self'; object-src 'none'; frame-ancestors 'none'\",\n  'X-Content-Type-Options': 'nosniff',\n}",
      why: "A wildcard CSP with 'unsafe-inline' blocks nothing, and a version banner helps attackers pick exploits. HSTS, a strict CSP and nosniff switch on the browser's own defences.",
    },
  },
  {
    missionId: 'cyber-transport-2', caseId: 'INC-0542', severity: 'high', category: 'A05 Security misconfiguration',
    alert: 'API reflects any Origin with credentials and has no rate limit.',
    comparison: {
      topic: 'CORS',
      language: 'js',
      vulnerable: "if (origin.includes('neonhq.test')) return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true' }",
      secure: "if (!TRUSTED_ORIGINS.includes(origin)) return {}\nreturn { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true', 'Vary': 'Origin' }",
      why: "includes() also matches https://neonhq.test.evil.example, which then reads users' data with their cookies. Exact allowlist matches only.",
    },
  },
  {
    missionId: 'cyber-supply-1', caseId: 'INC-0551', severity: 'critical', category: 'A05 Security misconfiguration (secrets)',
    alert: 'Live payments secret found in the public JavaScript bundle.',
    comparison: {
      topic: 'Secrets in the frontend',
      language: 'js',
      vulnerable: "const config = { paymentsSecret: 'sk_" + "live_…' }",
      secure: "// browser: no secrets, ask your own API\nawait fetch('/api/payments', { method: 'POST', body })\n// server: process.env.PAYMENTS_SECRET",
      why: 'Every visitor downloads the bundle, so anything in it is public. Secrets live in server environment variables; a leaked one must be rotated at once.',
    },
  },
  {
    missionId: 'cyber-supply-2', caseId: 'INC-0552', severity: 'high', category: 'A06 Vulnerable & outdated components',
    alert: 'Advisory feed matches packages in production.',
    comparison: {
      topic: 'Version comparison',
      language: 'js',
      vulnerable: "'1.10.0' < '1.9.2' // true: text comparison says the newer version is older",
      secure: "const parts = (v) => v.split('.').map(Number)\n// compare [1, 10, 0] with [1, 9, 2] number by number: 10 > 9",
      why: 'Comparing versions as text hides vulnerable packages or flags safe ones. Semantic versions compare part by part, as numbers.',
    },
  },
  {
    missionId: 'cyber-recovery-1', caseId: 'INC-0561', severity: 'medium', category: 'Resilience',
    alert: 'Ransomware at a neighbouring station. Backup plan unverified.',
  },
  {
    missionId: 'cyber-recovery-2', caseId: 'INC-0562', severity: 'high', category: 'WordPress hardening',
    alert: 'Client WordPress site: outdated core, admin account, no off-site backups.',
    comparison: {
      topic: 'wp-config.php',
      language: 'php',
      vulnerable: "define('WP_DEBUG', true);\ndefine('DISALLOW_FILE_EDIT', false);\n// wp-config.php permissions: 644",
      secure: "define('WP_DEBUG', false);\ndefine('DISALLOW_FILE_EDIT', true);\ndefine('FORCE_SSL_ADMIN', true);\n// wp-config.php permissions: 600",
      why: 'Debug output leaks internals, the built-in editor turns a stolen admin login into code execution, and a world-readable config exposes database credentials.',
    },
  },
]
