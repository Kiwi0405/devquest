// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
// @ts-expect-error -- plain ESM build script without type declarations
import { buildFunction, buildSeed, buildSql, FUNCTION_OUT, SEED_OUT, SQL_OUT } from '../../scripts/build-backend.mjs'

describe('Phase 7 paste-in files', () => {
  it('are up to date with the migration, curriculum, engine and game function (run node scripts/build-backend.mjs)', async () => {
    const seed = await buildSeed()
    expect(readFileSync(SEED_OUT, 'utf8')).toBe(seed)
    expect(readFileSync(SQL_OUT, 'utf8')).toBe(await buildSql(seed))
    expect(readFileSync(FUNCTION_OUT, 'utf8')).toBe(await buildFunction())
  }, 30_000)
})
