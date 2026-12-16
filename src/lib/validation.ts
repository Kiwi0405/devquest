/** Shared input rules. Mirrored by database CHECK constraints in Phase 7. */
export const NICKNAME_MIN = 3
export const NICKNAME_MAX = 20
const NICKNAME_PATTERN = /^[\p{L}\p{N}](?:[\p{L}\p{N} _-]*[\p{L}\p{N}])?$/u

export type ValidationResult = { ok: true; value: string } | { ok: false; error: string }

export function validateNickname(raw: string): ValidationResult {
  const value = raw.normalize('NFC').trim().replace(/\s+/g, ' ')
  if (value.length < NICKNAME_MIN) return { ok: false, error: `Use at least ${NICKNAME_MIN} characters.` }
  if (value.length > NICKNAME_MAX) return { ok: false, error: `Use at most ${NICKNAME_MAX} characters.` }
  if (!NICKNAME_PATTERN.test(value))
    return { ok: false, error: 'Use letters, numbers, spaces, - or _, starting and ending with a letter or number.' }
  return { ok: true, value }
}

export const PROJECT_NAME_MAX = 60
export const MAX_PROJECTS = 50
/** Characters across html + css + js. Keeps one project well inside device storage limits. */
export const MAX_PROJECT_CHARS = 200_000

export function validateProjectName(raw: string): ValidationResult {
  // eslint-disable-next-line no-control-regex -- stripping control characters is the point
  const value = raw.normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, '').trim().replace(/\s+/g, ' ')
  if (!value) return { ok: false, error: 'Give the project a name.' }
  if (value.length > PROJECT_NAME_MAX) return { ok: false, error: `Use at most ${PROJECT_NAME_MAX} characters.` }
  return { ok: true, value }
}

/** Size of a project's code, as counted against MAX_PROJECT_CHARS. */
export const codeSize = (files: { html: string; css: string; js?: string }) => files.html.length + files.css.length + (files.js?.length ?? 0)
