// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
// @ts-expect-error -- plain ESM build script without type declarations
import { bundleFunction, bundleSql, FUNCTION_OUT, SQL_OUT } from '../../scripts/bundle-copilot.mjs'

describe('dashboard paste-in files', () => {
  it('are up to date with supabase/functions/copilot and the migration (run node scripts/bundle-copilot.mjs)', () => {
    expect(readFileSync(FUNCTION_OUT, 'utf8')).toBe(bundleFunction())
    expect(readFileSync(SQL_OUT, 'utf8')).toBe(bundleSql())
  })
})
