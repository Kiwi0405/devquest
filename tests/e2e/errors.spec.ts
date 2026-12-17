import { expect, test } from '@playwright/test'
import { startAsGuest } from './helpers'

test.use({ serviceWorkers: 'block' }) // so page.route sees chunk requests

test('an unknown address shows a helpful page, not a blank screen', async ({ page }) => {
  await startAsGuest(page)
  await page.goto('/this/does/not/exist')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: /dashboard|home|command/i }).first()).toBeVisible()
})

test('a screen that fails to load shows a recoverable error and does not reload forever', async ({ page }) => {
  await startAsGuest(page)
  // break the Arena's code chunk: the app should recover once (fresh-deploy case), then explain
  await page.route(/\/assets\/ArenaPage-[^/]+\.js$/, (route) => route.abort())
  let loads = 0
  page.on('load', () => loads++)
  await page.evaluate(() => { history.pushState({}, '', '/arena'); dispatchEvent(new PopStateEvent('popstate')) })
  await expect(page.getByRole('button', { name: /Reload/ })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('link', { name: /Dashboard/ }).or(page.getByRole('button', { name: /Dashboard/ })).first()).toBeVisible()
  await expect(page.getByText(/updated|went wrong|offline/i).first()).toBeVisible()
  await page.waitForTimeout(2000)
  expect(loads).toBeLessThanOrEqual(1)
  // the rest of the app still works
  await page.unroute(/\/assets\/ArenaPage-[^/]+\.js$/)
  await page.goto('/map')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})
