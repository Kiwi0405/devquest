import { expect, test } from '@playwright/test'
import { startAsGuest } from './helpers'

// measure the network the page itself needs (the service worker would otherwise precache everything in the background)
test.use({ serviceWorkers: 'block' })

test('first load stays lean: no editor, AI or account code until it is needed', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Begin your quest' })).toBeVisible()
  const timing = await page.evaluate(() => {
    const res = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
    return {
      scripts: res.filter((r) => r.initiatorType === 'script' || r.name.endsWith('.js')).map((r) => ({ name: r.name.split('/').pop()!, bytes: r.decodedBodySize })),
      domContentLoaded: nav.domContentLoadedEventEnd,
    }
  })
  const names = timing.scripts.map((s) => s.name).join(' ')
  expect(names).not.toMatch(/monaco|editor\.main|supabase|copilot/i)
  const jsBytes = timing.scripts.reduce((n, s) => n + s.bytes, 0)
  test.info().annotations.push({ type: 'first-load JS (uncompressed)', description: `${Math.round(jsBytes / 1024)} KB in ${timing.scripts.length} files, DOMContentLoaded ${Math.round(timing.domContentLoaded)} ms` })
  expect(jsBytes).toBeLessThan(900 * 1024) // uncompressed; about 250 KB gzip
})

test('screens open quickly once the app is loaded', async ({ page }) => {
  await startAsGuest(page)
  for (const path of ['/map', '/missions/forest-roots-1', '/arena', '/cyber']) {
    const start = Date.now()
    await page.evaluate((p) => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')) }, path)
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    const ms = Date.now() - start
    test.info().annotations.push({ type: `open ${path}`, description: `${ms} ms` })
    expect(ms).toBeLessThan(3000)
  }
})
