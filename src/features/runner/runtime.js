/*
 * DevQuest sandbox runtime. Injected first into every script-sandbox page (see runner/document.ts) and run inside
 * <iframe sandbox="allow-scripts"> with an opaque origin and a CSP that blocks all network access.
 * It talks to the app only through postMessage, tagged with a per-run nonce.
 *
 * Plain JavaScript (no imports): it is inlined into the page as text. Keep it self-contained.
 */
;(function () {
  'use strict'
  var CONFIG = __DQ_CONFIG__
  var NONCE = CONFIG.nonce
  var MAX_LOGS = 500
  var MAX_TEXT = 2000
  var sentLogs = 0
  var post = function (type, payload) {
    try { window.parent.postMessage(Object.assign({ __dq: NONCE, type: type }, payload || {}), '*') } catch { /* the app went away */ }
  }

  // ───────────── inspect: a compact, safe preview of any value (cycles, DOM nodes, functions…) ─────────────
  function inspect(value, depth, seen) {
    depth = depth || 0
    seen = seen || []
    var t = typeof value
    if (value === null) return 'null'
    if (t === 'undefined') return 'undefined'
    if (t === 'string') return depth ? JSON.stringify(value) : value
    if (t === 'number' || t === 'boolean') return String(value)
    if (t === 'bigint') return value + 'n'
    if (t === 'symbol') return value.toString()
    if (t === 'function') return '[Function: ' + (value.name || 'anonymous') + ']'
    if (seen.indexOf(value) !== -1) return '[Circular]'
    if (value instanceof Error) return value.name + ': ' + value.message
    if (value instanceof Date) return isNaN(value) ? 'Invalid Date' : value.toISOString()
    if (value instanceof RegExp) return String(value)
    if (typeof Element !== 'undefined' && value instanceof Element) {
      var tag = '<' + value.tagName.toLowerCase()
      if (value.id) tag += ' id="' + value.id + '"'
      if (value.className && typeof value.className === 'string') tag += ' class="' + value.className + '"'
      return tag + '>'
    }
    if (typeof Node !== 'undefined' && value instanceof Node) return '[' + value.nodeName + ']'
    if (value instanceof Promise) return 'Promise { … }'
    if (depth > 3) return Array.isArray(value) ? '[Array]' : '[Object]'
    seen = seen.concat([value])
    if (Array.isArray(value)) {
      var items = value.slice(0, 50).map(function (v) { return inspect(v, depth + 1, seen) })
      if (value.length > 50) items.push('… ' + (value.length - 50) + ' more')
      return '[' + items.join(', ') + ']'
    }
    if (value instanceof Map) {
      var entries = []
      value.forEach(function (v, k) { if (entries.length < 50) entries.push(inspect(k, depth + 1, seen) + ' => ' + inspect(v, depth + 1, seen)) })
      return 'Map(' + value.size + ') {' + entries.join(', ') + '}'
    }
    if (value instanceof Set) {
      var vals = []
      value.forEach(function (v) { if (vals.length < 50) vals.push(inspect(v, depth + 1, seen)) })
      return 'Set(' + value.size + ') {' + vals.join(', ') + '}'
    }
    var keys
    try { keys = Object.keys(value) } catch { return '[Object]' }
    var name = value.constructor && value.constructor !== Object && value.constructor.name ? value.constructor.name + ' ' : ''
    var props = keys.slice(0, 50).map(function (k) {
      var v
      try { v = value[k] } catch { v = '[unreadable]' }
      var key = /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)
      return key + ': ' + inspect(v, depth + 1, seen)
    })
    if (keys.length > 50) props.push('… ' + (keys.length - 50) + ' more')
    return name + (props.length ? '{ ' + props.join(', ') + ' }' : '{}')
  }
  function clip(text) { return text.length > MAX_TEXT ? text.slice(0, MAX_TEXT) + '…' : text }

  // ───────────── console capture ─────────────
  var logs = []
  function record(level, args) {
    var text = clip(Array.prototype.map.call(args, function (a) { return inspect(a) }).join(' '))
    logs.push({ level: level, text: text })
    if (sentLogs < MAX_LOGS) {
      sentLogs++
      post('console', { level: level, text: text })
    } else if (sentLogs === MAX_LOGS) {
      sentLogs++
      post('console', { level: 'warn', text: 'Console output limit reached: further messages are hidden.' })
    }
  }
  var counters = {}
  var dqConsole = {
    log: function () { record('log', arguments) },
    info: function () { record('info', arguments) },
    debug: function () { record('debug', arguments) },
    warn: function () { record('warn', arguments) },
    error: function () { record('error', arguments) },
    table: function (data) { record('log', [data]) },
    dir: function (data) { record('log', [data]) },
    assert: function (cond) { if (!cond) record('error', ['Assertion failed:'].concat(Array.prototype.slice.call(arguments, 1))) },
    count: function (label) { label = label === undefined ? 'default' : String(label); counters[label] = (counters[label] || 0) + 1; record('log', [label + ': ' + counters[label]]) },
    clear: function () { logs.length = 0; post('console', { level: 'clear', text: '' }) },
    group: function () { if (arguments.length) record('log', arguments) },
    groupEnd: function () {},
    time: function () {},
    timeEnd: function () {},
  }
  try { Object.defineProperty(window, 'console', { value: dqConsole, configurable: true, writable: true }) } catch { window.console = dqConsole }

  // ───────────── errors, with line numbers from script.js ─────────────
  function where(stack) {
    var m = /script\.js:(\d+):(\d+)/.exec(String(stack || ''))
    return m ? { line: Number(m[1]), column: Number(m[2]) } : null
  }
  function describe(err) {
    if (err && typeof err === 'object' && 'message' in err) return (err.name || 'Error') + ': ' + err.message
    return 'Uncaught ' + inspect(err)
  }
  window.addEventListener('error', function (e) {
    var loc = e.filename && /script\.js$/.test(e.filename) ? { line: e.lineno, column: e.colno } : where(e.error && e.error.stack)
    post('error', { text: clip(e.error ? describe(e.error) : String(e.message)), line: loc ? loc.line : null, column: loc ? loc.column : null })
  })
  window.addEventListener('unhandledrejection', function (e) {
    var loc = where(e.reason && e.reason.stack)
    post('error', { text: clip('Unhandled promise rejection: ' + describe(e.reason)), line: loc ? loc.line : null, column: loc ? loc.column : null })
  })

  // ───────────── loop guard: an endless loop throws instead of freezing the page ─────────────
  var LOOP_LIMIT_MS = 2000
  var tickStart = 0
  var tickArmed = false
  window.__dqGuard = function () {
    if (!tickArmed) {
      tickArmed = true
      tickStart = Date.now()
      setTimeout(function () { tickArmed = false }, 0)
    } else if (Date.now() - tickStart > LOOP_LIMIT_MS) {
      tickArmed = false
      throw new RangeError('A loop ran for more than ' + LOOP_LIMIT_MS / 1000 + ' seconds, so DevQuest stopped it. Check that its condition eventually becomes false.')
    }
  }

  // ───────────── storage: the sandbox has no real storage, so give it a faithful in-memory one ─────────────
  function memoryStorage(seed) {
    var data = new Map(Object.entries(seed || {}).map(function (e) { return [e[0], String(e[1])] }))
    var store = {
      getItem: function (k) { k = String(k); return data.has(k) ? data.get(k) : null },
      setItem: function (k, v) { data.set(String(k), String(v)) },
      removeItem: function (k) { data.delete(String(k)) },
      clear: function () { data.clear() },
      key: function (i) { var ks = Array.from(data.keys()); return i < ks.length ? ks[i] : null },
      __snapshot: function () { return Object.fromEntries(data) },
    }
    Object.defineProperty(store, 'length', { get: function () { return data.size } })
    Object.defineProperty(store, '__snapshot', { enumerable: false })
    return store
  }
  var local = memoryStorage(CONFIG.storage)
  var session = memoryStorage()
  try {
    Object.defineProperty(window, 'localStorage', { value: local, configurable: true })
    Object.defineProperty(window, 'sessionStorage', { value: session, configurable: true })
  } catch { /* leave the native (blocked) storage in place */ }

  // ───────────── the City API: an offline, deterministic mock behind fetch() ─────────────
  var LINES = [
    { id: 'neon', name: 'Neon Line', color: '#ff4fd8', status: 'on-time', stations: ['Arcade', 'Holo Plaza', 'Glow Market', 'Pixel Pier'] },
    { id: 'circuit', name: 'Circuit Loop', color: '#00e5ff', status: 'delayed', stations: ['Server Row', 'Cache Corner', 'Byte Bridge'] },
    { id: 'pulse', name: 'Pulse Express', color: '#a3ff66', status: 'on-time', stations: ['Grid Gate', 'Signal Square', 'Echo Park', 'Synth Station', 'Bit Bay'] },
    { id: 'quantum', name: 'Quantum Spur', color: '#985eff', status: 'suspended', stations: ['Qubit Quay', 'Flux Field'] },
    { id: 'ember', name: 'Ember Branch', color: '#ffaa48', status: 'on-time', stations: ['Forge Street', 'Ash Avenue', 'Coal Court'] },
  ]
  var api = {
    calls: [],
    delayMs: 120,
    queued: [],
    /** The next request(s) answer with this HTTP status (and no data). */
    failNext: function (status, times) { for (var i = 0; i < (times || 1); i++) api.queued.push({ status: status || 500 }) },
    /** The next request rejects like a dropped connection. */
    dropNext: function () { api.queued.push({ drop: true }) },
    reset: function () { api.calls.length = 0; api.queued.length = 0; api.delayMs = 120 },
  }
  window.__dqApi = api
  var reports = []
  function route(method, path, body) {
    var m
    if (method === 'GET' && path === '/api/lines') return [200, LINES.map(function (l) { return { id: l.id, name: l.name, color: l.color, status: l.status } })]
    if (method === 'GET' && (m = /^\/api\/lines\/([\w-]+)$/.exec(path))) {
      var line = LINES.filter(function (l) { return l.id === m[1] })[0]
      return line ? [200, JSON.parse(JSON.stringify(line))] : [404, { error: 'No line called "' + m[1] + '"' }]
    }
    if (method === 'GET' && path === '/api/status') return [200, { grid: 'unstable', load: 0.87, rogueSignal: true }]
    if (method === 'GET' && path === '/api/alerts') return [200, [{ id: 1, level: 'warning', text: 'Rogue signal detected near Circuit Loop' }, { id: 2, level: 'info', text: 'Quantum Spur maintenance tonight' }]]
    if (method === 'POST' && path === '/api/reports') {
      var parsed
      try { parsed = JSON.parse(body || '{}') } catch { return [400, { error: 'The body must be JSON.' }] }
      if (!parsed || typeof parsed.text !== 'string' || !parsed.text.trim()) return [422, { error: 'A report needs some text.' }]
      var report = { id: reports.length + 1, text: parsed.text.trim() }
      reports.push(report)
      return [201, report]
    }
    return [404, { error: 'Unknown endpoint ' + method + ' ' + path }]
  }
  function cityFetch(input, init) {
    var url = typeof input === 'string' ? input : input && input.url ? input.url : String(input)
    var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase()
    var body = init && typeof init.body === 'string' ? init.body : null
    var path = url.replace(/^https?:\/\/api\.devquest\.city/i, '').replace(/^\.?\//, '/').split('?')[0]
    api.calls.push({ method: method, url: url })
    if (!/^\/api\//.test(path)) {
      return Promise.reject(new TypeError('Failed to fetch ' + url + ': DevQuest sandboxes are offline. Use the City API at /api/… (e.g. fetch("/api/lines")).'))
    }
    var planned = api.queued.shift()
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        if (planned && planned.drop) return reject(new TypeError('Failed to fetch: the connection to the City API dropped.'))
        var res = planned ? [planned.status, { error: 'The City API answered ' + planned.status + '.' }] : route(method, path, body)
        resolve(new Response(JSON.stringify(res[1]), { status: res[0], headers: { 'Content-Type': 'application/json' } }))
      }, api.delayMs)
    })
  }
  try { Object.defineProperty(window, 'fetch', { value: cityFetch, configurable: true, writable: true }) } catch { window.fetch = cityFetch }
  // nothing else may reach the network either (the CSP blocks it; these give a clear message instead of a silent failure)
  window.XMLHttpRequest = function () { throw new Error('XMLHttpRequest is disabled in DevQuest sandboxes. Use fetch("/api/…").') }

  // ───────────── the Security Lab database: a tiny, offline SQL engine for injection training ─────────────
  // Deliberately faithful where it matters for learning: string-built queries can be injected (quotes, OR, comments,
  // stacked statements), and `?` placeholders bind values as data that can never change the query.
  function SqlError(message) { var e = new Error(message); e.name = 'SqlError'; return e }
  var SEED = {
    users: [
      { id: 1, username: 'ada', password: 'lovelace-42', role: 'admin', email: 'ada@neonbank.test' },
      { id: 2, username: 'nyx', password: 'shadow-run', role: 'member', email: 'nyx@neonbank.test' },
      { id: 3, username: 'rio', password: 'pixel-pier', role: 'member', email: 'rio@neonbank.test' },
    ],
    products: [
      { id: 1, name: 'Neon Visor', category: 'gear', price: 120, hidden: 0 },
      { id: 2, name: 'Pulse Gloves', category: 'gear', price: 80, hidden: 0 },
      { id: 3, name: 'Glow Ink', category: 'art', price: 15, hidden: 0 },
      { id: 4, name: 'Prototype Key', category: 'internal', price: 9999, hidden: 1 },
    ],
  }
  var tables
  function tokenize(sql) {
    var out = [], i = 0, n = sql.length
    while (i < n) {
      var c = sql[i]
      if (/\s/.test(c)) { i++; continue }
      if (c === '-' && sql[i + 1] === '-') { while (i < n && sql[i] !== '\n') i++; continue }
      if (c === "'") {
        var str = '', j = i + 1, closed = false
        while (j < n) {
          if (sql[j] === "'") { if (sql[j + 1] === "'") { str += "'"; j += 2; continue } closed = true; break }
          str += sql[j++]
        }
        if (!closed) throw SqlError('unrecognized token: "' + sql.slice(i, i + 20) + '" (an unclosed quote)')
        out.push({ t: 'str', v: str }); i = j + 1; continue
      }
      var m = /^\d+(\.\d+)?/.exec(sql.slice(i))
      if (m) { out.push({ t: 'num', v: Number(m[0]) }); i += m[0].length; continue }
      m = /^[A-Za-z_][\w]*/.exec(sql.slice(i))
      if (m) { out.push({ t: 'word', v: m[0] }); i += m[0].length; continue }
      m = /^(<=|>=|<>|!=|[=<>(),;*?])/.exec(sql.slice(i))
      if (m) { out.push({ t: 'op', v: m[0] }); i += m[0].length; continue }
      throw SqlError('near "' + c + '": syntax error')
    }
    return out
  }
  function runSql(sql, params) {
    if (typeof sql !== 'string') throw SqlError('db.query needs the SQL as a string')
    params = params || []
    var toks = tokenize(sql), pos = 0, paramIndex = 0, result = []
    var peek = function () { return toks[pos] }
    var isWord = function (w) { var t = toks[pos]; return t && t.t === 'word' && t.v.toUpperCase() === w }
    var isOp = function (o) { var t = toks[pos]; return t && t.t === 'op' && t.v === o }
    var expectWord = function (w) { if (!isWord(w)) throw SqlError('near "' + (peek() ? peek().v : 'end') + '": expected ' + w); pos++ }
    var name = function () { var t = toks[pos]; if (!t || t.t !== 'word') throw SqlError('near "' + (t ? t.v : 'end') + '": expected a name'); pos++; return t.v }
    var table = function (tn) { var rows = tables[tn.toLowerCase()]; if (!rows) throw SqlError('no such table: ' + tn); return rows }
    function operand() {
      var t = toks[pos++]
      if (!t) throw SqlError('incomplete input')
      if (t.t === 'str' || t.t === 'num') return function () { return t.v }
      if (t.t === 'op' && t.v === '?') {
        if (paramIndex >= params.length) throw SqlError('not enough values for the ? placeholders')
        var v = params[paramIndex++]
        return function () { return v }
      }
      if (t.t === 'word') return function (row) { if (!(t.v in row)) throw SqlError('no such column: ' + t.v); return row[t.v] }
      throw SqlError('near "' + t.v + '": syntax error')
    }
    function factor() {
      if (isWord('NOT')) { pos++; var f = factor(); return function (r) { return !f(r) } }
      if (isOp('(')) { pos++; var e = expr(); if (!isOp(')')) throw SqlError('expected )'); pos++; return e }
      var a = operand(), t = peek()
      var op = t && (t.t === 'op' ? t.v : t.t === 'word' && t.v.toUpperCase() === 'LIKE' ? 'LIKE' : null)
      if (!op || !/^(=|!=|<>|<|>|<=|>=|LIKE)$/.test(op)) return function (r) { return !!a(r) }
      pos++
      var b = operand()
      return function (r) {
        var x = a(r), y = b(r)
        switch (op) {
          case '=': return x == y // eslint-disable-line eqeqeq
          case '!=': case '<>': return x != y // eslint-disable-line eqeqeq
          case '<': return x < y
          case '>': return x > y
          case '<=': return x <= y
          case '>=': return x >= y
          default: return new RegExp('^' + String(y).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', 'i').test(String(x))
        }
      }
    }
    function term() { var f = factor(); while (isWord('AND')) { pos++; var g = factor(), h = f; f = (function (h, g) { return function (r) { return h(r) && g(r) } })(h, g) } return f }
    function expr() { var f = term(); while (isWord('OR')) { pos++; var g = term(), h = f; f = (function (h, g) { return function (r) { return h(r) || g(r) } })(h, g) } return f }
    function select() {
      expectWord('SELECT')
      var cols = []
      if (isOp('*')) { pos++; cols = null } else { cols.push(name()); while (isOp(',')) { pos++; cols.push(name()) } }
      expectWord('FROM')
      var rows = table(name()), where = function () { return true }
      if (isWord('WHERE')) { pos++; where = expr() }
      var picked = rows.filter(function (r) { return where(r) })
      if (isWord('ORDER')) {
        pos++; expectWord('BY')
        var col = name(), dir = 1
        if (isWord('DESC')) { pos++; dir = -1 } else if (isWord('ASC')) pos++
        picked.sort(function (a, b) { return a[col] < b[col] ? -dir : a[col] > b[col] ? dir : 0 })
      }
      if (isWord('LIMIT')) { pos++; var lim = operand()(); picked = picked.slice(0, Number(lim)) }
      return picked.map(function (r) {
        var o = {}
        ;(cols || Object.keys(r)).forEach(function (c) { if (!(c in r)) throw SqlError('no such column: ' + c); o[c] = r[c] })
        return o
      })
    }
    function statement() {
      if (isWord('SELECT')) { result = select(); return }
      if (isWord('DROP')) { pos++; expectWord('TABLE'); var tn = name(); table(tn); delete tables[tn.toLowerCase()]; result = []; return }
      if (isWord('DELETE')) {
        pos++; expectWord('FROM'); var dn = name(), rows = table(dn), w = function () { return true }
        if (isWord('WHERE')) { pos++; w = expr() }
        tables[dn.toLowerCase()] = rows.filter(function (r) { return !w(r) }); result = []; return
      }
      throw SqlError('near "' + (peek() ? peek().v : 'end') + '": this lab database understands SELECT, DELETE and DROP TABLE')
    }
    while (pos < toks.length) {
      if (isOp(';')) { pos++; continue }
      statement()
      if (pos < toks.length && !isOp(';')) throw SqlError('near "' + peek().v + '": syntax error')
    }
    if (paramIndex < params.length) throw SqlError('more values than ? placeholders')
    return JSON.parse(JSON.stringify(result))
  }
  var db = {
    /** Every query run, in order: { sql, params }. */
    log: [],
    /** Runs SQL against the lab database. `?` placeholders take their values from params, in order. */
    query: function (sql, params) {
      db.log.push({ sql: String(sql), params: (params || []).slice() })
      return runSql(sql, params)
    },
    tables: function () { return Object.keys(tables) },
    reset: function () { tables = JSON.parse(JSON.stringify(SEED)); db.log.length = 0 },
  }
  db.reset()
  try { Object.defineProperty(window, 'db', { value: db, configurable: true, writable: true }) } catch { window.db = db }

  // ───────────── test harness ─────────────
  function equal(a, b, seen) {
    if (Object.is(a, b)) return true
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
    seen = seen || []
    for (var i = 0; i < seen.length; i++) if (seen[i][0] === a && seen[i][1] === b) return true
    seen = seen.concat([[a, b]])
    if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false
    if (a instanceof Date) return a.getTime() === b.getTime()
    if (a instanceof RegExp) return String(a) === String(b)
    if (a instanceof Map || a instanceof Set) {
      if (a.size !== b.size) return false
      return equal(Array.from(a.entries()), Array.from(b.entries()), seen)
    }
    var ka = Object.keys(a), kb = Object.keys(b)
    if (ka.length !== kb.length) return false
    for (var j = 0; j < ka.length; j++) {
      if (!Object.prototype.hasOwnProperty.call(b, ka[j]) || !equal(a[ka[j]], b[ka[j]], seen)) return false
    }
    return true
  }
  function show(v) { return clip(inspect(v, 1)) }
  class AssertionError extends Error {
    constructor(message) { super(message); this.name = 'AssertionError' }
  }

  function expect(actual, what) {
    var prefix = what ? what + ': ' : ''
    function make(negated) {
      function check(ok, message) { if (ok === negated) throw new AssertionError(prefix + (negated ? 'did not expect ' + message : message)) }
      var m = {
        toBe: function (exp) { check(Object.is(actual, exp), negated ? show(exp) : 'expected ' + show(exp) + ', got ' + show(actual)) },
        toEqual: function (exp) { check(equal(actual, exp), negated ? show(exp) : 'expected ' + show(exp) + ', got ' + show(actual)) },
        toBeTruthy: function () { check(!!actual, negated ? 'a truthy value, got ' + show(actual) : 'a truthy value, got ' + show(actual)) },
        toBeFalsy: function () { check(!actual, 'a falsy value, got ' + show(actual)) },
        toBeDefined: function () { check(actual !== undefined, negated ? 'a defined value' : 'a value, got undefined') },
        toBeUndefined: function () { check(actual === undefined, 'undefined, got ' + show(actual)) },
        toBeNull: function () { check(actual === null, 'null, got ' + show(actual)) },
        toBeTypeOf: function (type) { check(typeof actual === type, 'a ' + type + ', got ' + (actual === null ? 'null' : typeof actual)) },
        toBeInstanceOf: function (C) { check(actual instanceof C, 'an instance of ' + (C && C.name) + ', got ' + show(actual)) },
        toBeGreaterThan: function (n) { check(actual > n, 'more than ' + show(n) + ', got ' + show(actual)) },
        toBeGreaterThanOrEqual: function (n) { check(actual >= n, 'at least ' + show(n) + ', got ' + show(actual)) },
        toBeLessThan: function (n) { check(actual < n, 'less than ' + show(n) + ', got ' + show(actual)) },
        toBeCloseTo: function (n, digits) { var p = Math.pow(10, -(digits === undefined ? 2 : digits)) / 2; check(Math.abs(actual - n) < p, 'about ' + show(n) + ', got ' + show(actual)) },
        toContain: function (item) {
          var ok = typeof actual === 'string' ? actual.indexOf(item) !== -1 : actual && typeof actual.indexOf === 'function' ? actual.indexOf(item) !== -1 : false
          check(ok, show(actual) + ' to contain ' + show(item))
        },
        toMatch: function (re) { var ok = typeof actual === 'string' && (re instanceof RegExp ? re.test(actual) : actual.indexOf(re) !== -1); check(ok, show(actual) + ' to match ' + show(re)) },
        toHaveLength: function (n) { var len = actual == null ? undefined : actual.length; check(len === n, 'a length of ' + n + ', got ' + show(len)) },
        toThrow: function (match) {
          if (typeof actual !== 'function') throw new AssertionError(prefix + 'toThrow needs a function to call')
          var threw = false, err
          try { actual() } catch (e) { threw = true; err = e }
          var ok = threw && (match === undefined || (match instanceof RegExp ? match.test(err && err.message) : String(err && err.message).indexOf(match) !== -1))
          check(ok, threw ? 'an error matching ' + show(match) + ', got "' + (err && err.message) + '"' : 'it to throw an error')
        },
      }
      return m
    }
    var api_ = make(false)
    api_.not = make(true)
    return api_
  }
  function $(sel) { return document.querySelector(sel) }
  function $$(sel) { return Array.from(document.querySelectorAll(sel)) }
  function need(el, what) {
    if (!el) throw new AssertionError('Could not find ' + (what || 'the element') + ' on the page.')
    return el
  }
  function click(el) { need(el).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })) }
  function input(el, value) {
    el = need(el)
    el.value = value
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
  }
  function submit(form) { need(form, 'the form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })) }
  function key(el, k) {
    el = need(el)
    el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))
    el.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true, cancelable: true }))
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms || 0) }) }
  function until(fn, ms, message) {
    var deadline = Date.now() + (ms || 1500)
    return new Promise(function (resolve, reject) {
      (function poll() {
        var v
        try { v = fn() } catch { v = false }
        if (v) return resolve(v)
        if (Date.now() > deadline) return reject(new AssertionError(message || 'Waited, but the page never got there.'))
        setTimeout(poll, 25)
      })()
    })
  }
  var helpers = {
    expect: expect, $: $, $$: $$, click: click, input: input, submit: submit, key: key, wait: wait, until: until,
    logs: function () { return logs.map(function (l) { return l.text }) },
    api: api,
    db: db,
    storage: { get: function (k) { return local.getItem(k) }, all: function () { return local.__snapshot() } },
  }

  var tests = []
  var TEST_TIMEOUT_MS = 3000
  function friendly(e) {
    if (e instanceof AssertionError) return e.message
    var loc = where(e && e.stack)
    var text = describe(e)
    if (e instanceof ReferenceError) text += ' (check the name, and that it is declared at the top level of script.js)'
    return clip(text + (loc ? ' (script.js line ' + loc.line + ')' : ''))
  }
  function runOne(t) {
    return new Promise(function (resolve) {
      var done = false
      var timer = setTimeout(function () { if (!done) { done = true; resolve({ id: t.id, passed: false, detail: 'This check timed out. Is something still waiting, or did a promise never settle?' }) } }, TEST_TIMEOUT_MS)
      Promise.resolve().then(function () { return t.fn(helpers) }).then(
        function () { if (!done) { done = true; clearTimeout(timer); resolve({ id: t.id, passed: true }) } },
        function (e) { if (!done) { done = true; clearTimeout(timer); resolve({ id: t.id, passed: false, detail: friendly(e) }) } },
      )
    })
  }
  function whenLoaded() {
    return new Promise(function (resolve) {
      if (document.readyState === 'complete') resolve()
      else window.addEventListener('load', function () { resolve() }, { once: true })
    })
  }

  window.__dq = {
    test: function (id, fn) { tests.push({ id: id, fn: fn }) },
    start: function () {
      whenLoaded().then(function () { return wait(60) }).then(function () {
        var results = []
        return tests.reduce(function (p, t) {
          return p.then(function () { return runOne(t).then(function (r) { results.push(r) }) })
        }, Promise.resolve()).then(function () { post('results', { results: results }) })
      })
    },
  }
  whenLoaded().then(function () { post('ready', {}) })
})()
