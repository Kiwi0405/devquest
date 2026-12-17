import type { MissionContent } from '../content'
import { check, code, concept, md, q, quiz } from '../builders'
import { cyberCss, js, labPage } from './shared'

const siteData = js`// Snapshot of the client's WordPress site, gathered by the audit agent.
const SITE = {
  version: '6.2.0',
  latestVersion: '6.7.1',
  config: { WP_DEBUG: true, DISALLOW_FILE_EDIT: false, FORCE_SSL_ADMIN: false },
  users: [
    { login: 'admin', role: 'administrator', twoFactor: false },
    { login: 'kritika', role: 'administrator', twoFactor: true },
    { login: 'editor1', role: 'editor', twoFactor: false },
  ],
  plugins: [
    { name: 'contact-form', version: '5.9', latest: '5.10', active: true },
    { name: 'seo-pack', version: '3.2.0', latest: '3.2.0', active: true },
    { name: 'old-slider', version: '2.0', latest: '2.0', active: false },
  ],
  xmlrpc: true,
  permissions: { 'wp-config.php': '644' },
  backups: { lastRunDays: 30, offsite: false },
}
`

const architectStarter = siteData + js`
// Returns findings { id, severity, fix }, most severe first.
function auditWordPress(site) {
  const findings = []
  if (site.config.WP_DEBUG) findings.push({ id: 'debug-on', severity: 'medium', fix: 'Set WP_DEBUG to false in production.' })
  return findings
}

console.table(auditWordPress(SITE))
`

const architectSolution = siteData + js`
const RANK = { critical: 0, high: 1, medium: 2, low: 3 }
const SAFE_CONFIG_MODES = ['400', '440', '600', '640']

function compareVersions(a, b) {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] || 0
    const y = pb[i] || 0
    if (x !== y) return x < y ? -1 : 1
  }
  return 0
}

// Returns findings { id, severity, fix }, most severe first.
function auditWordPress(site) {
  const findings = []
  const add = (id, severity, fix) => findings.push({ id, severity, fix })

  if (site.backups.lastRunDays > 1 || !site.backups.offsite) add('backups', 'critical', 'Run automatic daily backups, keep a copy off-site, and test a restore.')
  if (compareVersions(site.version, site.latestVersion) < 0) add('core-outdated', 'high', 'Update WordPress core to ' + site.latestVersion + '.')
  if (site.config.DISALLOW_FILE_EDIT !== true) add('file-edit', 'high', "Add define('DISALLOW_FILE_EDIT', true) to wp-config.php.")
  if (site.config.FORCE_SSL_ADMIN !== true) add('ssl-admin', 'high', "Add define('FORCE_SSL_ADMIN', true) so the admin only works over HTTPS.")
  if (site.config.WP_DEBUG) add('debug-on', 'medium', 'Set WP_DEBUG to false in production.')
  if (site.users.some((u) => u.role === 'administrator' && !u.twoFactor)) add('admin-2fa', 'high', 'Turn on two-factor authentication for every administrator.')
  if (site.users.some((u) => u.login === 'admin')) add('admin-username', 'medium', 'Replace the "admin" account with a personal, non-obvious username.')
  for (const p of site.plugins) {
    if (!p.active) add('plugin-unused:' + p.name, 'medium', 'Delete the inactive plugin ' + p.name + '.')
    else if (compareVersions(p.version, p.latest) < 0) add('plugin-outdated:' + p.name, 'high', 'Update ' + p.name + ' to ' + p.latest + '.')
  }
  if (site.xmlrpc) add('xmlrpc', 'medium', 'Disable XML-RPC unless an app needs it.')
  if (!SAFE_CONFIG_MODES.includes(site.permissions['wp-config.php'])) add('config-permissions', 'high', 'Make wp-config.php readable only by its owner (600 or 640).')

  return findings.sort((a, b) => RANK[a.severity] - RANK[b.severity] || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
}

console.table(auditWordPress(SITE))
`

const secureSite = js`const secure = {
  version: '6.7.1', latestVersion: '6.7.1',
  config: { WP_DEBUG: false, DISALLOW_FILE_EDIT: true, FORCE_SSL_ADMIN: true },
  users: [{ login: 'kritika', role: 'administrator', twoFactor: true }, { login: 'writer', role: 'editor', twoFactor: false }],
  plugins: [{ name: 'seo-pack', version: '3.2.0', latest: '3.2.0', active: true }],
  xmlrpc: false,
  permissions: { 'wp-config.php': '600' },
  backups: { lastRunDays: 1, offsite: true },
}
`

/** Cyber Defense HQ, chapter 7: Recovery Bay. */
export const CYBER_RECOVERY: MissionContent[] = [
  {
    missionId: 'cyber-recovery-1',
    steps: [
      concept('Backups and incident response', md(
        'Every defence eventually fails somewhere. Recovery decides whether that is a bad day or the end of the project.',
        '',
        '**The 3-2-1 rule**: keep **3** copies of your data, on **2** different kinds of storage, with **1** copy off-site (and ideally one that ransomware can\'t reach: offline or immutable).',
        '',
        'Two numbers define a plan:',
        '- **RPO** (recovery point objective): how much data you can afford to lose. Daily backups mean an RPO of up to one day.',
        '- **RTO** (recovery time objective): how long you can afford to be down.',
        '',
        'A backup you have never **restored** is a hope, not a backup. Test restores regularly.',
        '',
        '**Incident response**, in order: **prepare** (plans, contacts, backups) → **detect and analyse** → **contain** (stop the spread: disconnect, revoke keys) → **eradicate** (remove the cause) → **recover** (restore clean systems) → **learn** (a blameless review, then fix the gaps).',
      )),
      quiz('Backup protocol', [
        q('r1-q1', 'Which setup follows the 3-2-1 rule?', ['3 copies on the same server', 'The live data, a copy on an external drive, and a copy in a different cloud region', 'One backup, checked three times', 'Two copies on two laptops in the same office'], 1,
          'Three copies, two kinds of storage (disk and cloud), one off-site. The others share a single point of failure.'),
        q('r1-q2', 'Backups run every night at 02:00. The database is lost at 18:00. What is the worst-case data loss?', ['None', 'About 16 hours', '24 hours', '2 hours'], 1,
          'Everything since the last backup (02:00) is lost: about 16 hours. Your RPO is up to one day.'),
        q('r1-q3', 'Ransomware is encrypting files on one server right now. What do you do first?', ['Restore from backup', 'Contain it: isolate the server from the network', 'Pay the ransom', 'Write the post-incident review'], 1,
          'Contain first, so it can\'t spread or encrypt your backups. Restoring onto an infected network just loses the backup too.'),
        q('r1-q4', 'How do you know your backups work?', ['The backup job reports success', 'You regularly restore one and check the result', 'The files are large', 'They are encrypted'], 1,
          'Only a real restore proves a backup is complete and usable.'),
        q('r1-q5', 'Which backup survives an attacker who has taken over your admin account?', ['A copy on the same server', 'A synced folder', 'An offline or immutable off-site copy', 'A copy in the web root'], 2,
          'Anything the attacker\'s account can reach, they can delete or encrypt. Offline and immutable copies are out of their reach.'),
        q('r1-q6', 'What is the goal of the "learn" step after an incident?', ['Find someone to blame', 'Understand the root cause and fix the gaps so it can\'t happen the same way again', 'Delete the logs', 'Close the ticket quickly'], 1,
          'Blameless reviews get honest answers, and honest answers are what prevent the next incident.'),
      ]),
    ],
  },
  {
    missionId: 'cyber-recovery-2',
    steps: [
      concept('Hardening WordPress', md(
        'WordPress powers a huge share of the web, so it is attacked constantly, mostly by bots looking for easy wins. The usual holes:',
        '- **Outdated core and plugins**: the large majority of reported WordPress vulnerabilities are in plugins. Update them, and delete inactive or abandoned ones (inactive code can still be reachable).',
        '- **wp-config.php**: `define(\'DISALLOW_FILE_EDIT\', true)` removes the built-in code editor (a stolen admin login can\'t become code execution); `FORCE_SSL_ADMIN` keeps the admin on HTTPS; `WP_DEBUG` off in production stops error details leaking. Make the file readable only by its owner (permissions `600` or `640`, never world-readable `644`).',
        '- **Accounts**: no account called `admin` (the first guess of every bot), two-factor authentication for every administrator, and the least privilege each person needs.',
        '- **XML-RPC**: an old remote API that is often used for brute-force attacks. Disable it unless an app needs it.',
        '- **Backups**: daily, automatic, off-site, and tested.',
      )),
      code({
        title: 'Audit the client site',
        instructions: md(
          'Write `auditWordPress(site)`. It returns one finding `{ id, severity, fix }` per problem (`fix` is a non-empty sentence), using these ids and severities:',
          '- `backups` · **critical**: the last backup ran more than 1 day ago, or there is no off-site copy.',
          '- `core-outdated` · **high**: `version` is older than `latestVersion` (compare numerically).',
          '- `file-edit` · **high**: `config.DISALLOW_FILE_EDIT` isn\'t `true`.',
          '- `ssl-admin` · **high**: `config.FORCE_SSL_ADMIN` isn\'t `true`.',
          '- `admin-2fa` · **high**: any `administrator` without `twoFactor`.',
          '- `config-permissions` · **high**: `permissions[\'wp-config.php\']` isn\'t one of `400`, `440`, `600`, `640`.',
          '- `plugin-outdated:<name>` · **high**: an **active** plugin older than its `latest`.',
          '- `debug-on` · **medium**: `config.WP_DEBUG` is on.',
          '- `admin-username` · **medium**: a user with the login `admin`.',
          '- `plugin-unused:<name>` · **medium**: an **inactive** plugin.',
          '- `xmlrpc` · **medium**: `xmlrpc` is enabled.',
          '',
          'Sort by severity (critical, high, medium, low), then by `id` alphabetically. A fully hardened site returns `[]`.',
        ),
        starter: { html: labPage('Security Architect', 'SITE holds a snapshot of the client\'s WordPress install.'), css: cyberCss, js: architectStarter },
        checks: [
          check.test('secure', 'A hardened site has no findings', secureSite + js`expect(auditWordPress(secure), 'findings for a hardened site').toEqual([])`),
          check.test('all', 'Finds every weakness in the client site', js`const ids = auditWordPress(SITE).map((f) => f.id).sort()
expect(ids, 'finding ids').toEqual(['admin-2fa', 'admin-username', 'backups', 'config-permissions', 'core-outdated', 'debug-on', 'file-edit', 'plugin-outdated:contact-form', 'plugin-unused:old-slider', 'ssl-admin', 'xmlrpc'])`),
          check.test('order', 'Ranks findings by severity, then id', js`const out = auditWordPress(SITE)
expect(out.map((f) => f.id), 'order').toEqual(['backups', 'admin-2fa', 'config-permissions', 'core-outdated', 'file-edit', 'plugin-outdated:contact-form', 'ssl-admin', 'admin-username', 'debug-on', 'plugin-unused:old-slider', 'xmlrpc'])
expect(out.map((f) => f.severity).slice(0, 2), 'first severities').toEqual(['critical', 'high'])`),
          check.test('fixes', 'Every finding explains the fix', js`for (const f of auditWordPress(SITE)) expect(typeof f.fix === 'string' && f.fix.trim().length > 10, 'fix for ' + f.id).toBe(true)`),
          check.test('versions', 'Compares versions numerically', secureSite + js`const site = { ...secure, plugins: [{ name: 'forms', version: '5.10', latest: '5.9', active: true }], version: '6.10.0', latestVersion: '6.9.9' }
expect(auditWordPress(site), 'findings when installed versions are newer').toEqual([])`),
          check.test('backups', 'Off-site matters as much as frequency', secureSite + js`expect(auditWordPress({ ...secure, backups: { lastRunDays: 0, offsite: false } }).map((f) => f.id), 'daily but on-site only').toEqual(['backups'])
expect(auditWordPress({ ...secure, permissions: { 'wp-config.php': '640' } }), 'wp-config.php at 640').toEqual([])`),
        ],
        hints: [
          'One if per rule, each pushing a finding. Then sort the whole list once at the end.',
          'You need a numeric version comparison (split on ".", compare parts as numbers) for core and plugins. Sort with a rank map like { critical: 0, high: 1, medium: 2, low: 3 }, falling back to comparing ids.',
          "if (site.backups.lastRunDays > 1 || !site.backups.offsite) add('backups', 'critical', 'Run daily off-site backups and test a restore.')\n// …\nreturn findings.sort((a, b) => RANK[a.severity] - RANK[b.severity] || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))",
        ],
        solution: { html: labPage('Security Architect', 'SITE holds a snapshot of the client\'s WordPress install.'), css: cyberCss, js: architectSolution },
        explanation: 'A security architect\'s job is less about any single fix than about seeing the whole system and ranking the risks, so the client fixes what matters first. Tools like WPScan automate this for real WordPress sites; now you know what they look for and why.',
      }),
    ],
  },
]
