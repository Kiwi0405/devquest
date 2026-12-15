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
