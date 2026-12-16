import { parse, type Node } from 'acorn'

/** Name of the guard function the sandbox runtime defines. Learners never see or call it. */
export const GUARD = '__dqGuard'

export interface SyntaxProblem {
  message: string
  /** 1-based, matching the editor's line numbers. */
  line: number
  column: number
}

export type Instrumented = { ok: true; code: string } | { ok: false; error: SyntaxProblem }

const LOOPS = new Set(['ForStatement', 'ForInStatement', 'ForOfStatement', 'WhileStatement', 'DoWhileStatement'])

type AnyNode = Node & { [key: string]: unknown }

function isNode(v: unknown): v is AnyNode {
  return typeof v === 'object' && v !== null && typeof (v as { type?: unknown }).type === 'string'
}

/**
 * Parses learner JavaScript and puts a guard call at the start of every loop body, so an endless loop
 * throws a friendly error instead of freezing the page. No newlines are inserted: line numbers in error
 * messages still match the learner's code. Syntax errors come back with a position instead.
 */
export function instrument(source: string, sourceType: 'script' | 'module' = 'script'): Instrumented {
  let ast: Node
  try {
    ast = parse(source, { ecmaVersion: 'latest', sourceType, locations: true, allowHashBang: true })
  } catch (e) {
    const err = e as SyntaxError & { loc?: { line: number; column: number } }
    const message = String(err.message).replace(/\s*\(\d+:\d+\)$/, '')
    return { ok: false, error: { message, line: err.loc?.line ?? 1, column: (err.loc?.column ?? 0) + 1 } }
  }

  const inserts: { at: number; text: string }[] = []
  const visit = (node: AnyNode) => {
    if (LOOPS.has(node.type)) {
      const body = node.body as AnyNode
      if (body.type === 'BlockStatement') inserts.push({ at: body.start + 1, text: `${GUARD}();` })
      else {
        inserts.push({ at: body.start, text: `{${GUARD}();` })
        inserts.push({ at: body.end, text: '}' })
      }
    }
    for (const key of Object.keys(node)) {
      if (key === 'loc') continue
      const v = node[key]
      if (Array.isArray(v)) v.forEach((c) => isNode(c) && visit(c))
      else if (isNode(v)) visit(v)
    }
  }
  visit(ast as AnyNode)

  // apply from the end so earlier offsets stay valid; at equal offsets keep insertion order
  const ordered = inserts.map((ins, i) => ({ ...ins, i })).sort((a, b) => b.at - a.at || b.i - a.i)
  let code = source
  for (const { at, text } of ordered) code = code.slice(0, at) + text + code.slice(at)
  return { ok: true, code }
}
