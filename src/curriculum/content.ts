/**
 * Playable mission content. Outlines (title, story, XP) live in worlds.ts; the steps a
 * learner actually works through live here, keyed by mission id.
 */

/**
 * An automated objective check. DOM/style checks render the learner's HTML/CSS in a script-free sandbox;
 * `test` checks run JavaScript in the script sandbox (features/runner) after the learner's code.
 */
export type Check = {
  id: string
  /** What the learner sees in the objectives list. */
  label: string
  /** Viewport width in px to render at (default 1024). */
  viewport?: number
} & (
  | { type: 'doctype' }
  | { type: 'exists'; selector: string; min?: number; max?: number }
  | { type: 'attr'; selector: string; attr: string; pattern?: string }
  | { type: 'text'; selector: string; pattern: string }
  | { type: 'style'; selector: string; prop: string; pattern: string; negate?: boolean }
  | { type: 'size'; selector: string; dimension: 'width' | 'height'; px: number; tolerance?: number }
  | { type: 'source'; file: 'html' | 'css' | 'js'; pattern: string; flags?: string; negate?: boolean }
  /**
   * JavaScript run in the script sandbox after the learner's code and the page's load event. It may be async and
   * gets helpers (expect, $, $$, click, input, submit, wait, until, logs, api, storage, db = the Security Lab SQL database). It passes unless it throws.
   * `storage` seeds localStorage and `before` runs setup code (e.g. `api.failNext(500)`) before the learner's code;
   * either gives the check its own fresh page.
   */
  | { type: 'test'; code: string; storage?: Record<string, string>; before?: string }
  | { type: 'labels' }
  | { type: 'alt' }
  | { type: 'headings' }
  | { type: 'contrast'; selector: string; min: number }
  | { type: 'no-overflow' }
  /** Passes when any of the computed properties differs between a 375px and a 1024px viewport. */
  | { type: 'responsive'; selector: string; props: string[] }
)

export interface Files {
  html: string
  css: string
  /** script.js. Present in JavaScript missions and Code Arena projects. */
  js?: string
}

export interface Question {
  id: string
  prompt: string
  code?: string
  options: string[]
  answer: number
  explanation: string
}

export type Step =
  | { kind: 'concept'; title: string; body: string; example?: { language: 'html' | 'css' | 'js'; code: string } }
  | { kind: 'quiz'; title: string; passRatio: number; questions: Question[] }
  | {
      kind: 'code'
      title: string
      instructions: string
      starter: Files
      checks: Check[]
      /** Progressive hints: concept → technique → partial code. */
      hints: [string, string, string]
      solution: Files
      explanation: string
    }

export interface MissionContent {
  missionId: string
  steps: Step[]
}

export interface BossContent {
  worldId: string
  briefing: string
  starter: Files
  checks: Check[]
  /** Hints only; bosses never reveal a full solution. */
  hints: [string, string, string]
  /**
   * Used by the automated content verifier only; never shown in the UI.
   * Phase 7 moves solutions and verification server-side.
   */
  referenceSolution: Files
}
