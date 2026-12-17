import { describe, expect, it } from 'vitest'
import { describeError, isChunkLoadError } from './errors'

describe('error helpers', () => {
  it('recognises stale or missing lazy chunks across browsers', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://x/assets/A.js'))).toBe(true)
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true)
    expect(isChunkLoadError(new Error('error loading dynamically imported module'))).toBe(true)
    expect(isChunkLoadError(new Error('Cannot read properties of undefined'))).toBe(false)
  })
  it('never shows internals to the learner', () => {
    expect(describeError(new Error('x is undefined at foo.js:1'))).not.toMatch(/undefined|foo\.js/)
  })
})
