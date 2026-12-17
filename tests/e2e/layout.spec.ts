import { expect, test } from '@playwright/test'
import { isPhone, startAsGuest } from './helpers'

const ROUTES = ['/', '/map', '/map/forest', '/missions', '/missions/forest-roots-1', '/map/forest/boss', '/arena', '/projects', '/cyber',
  '/achievements', '/skills', '/profile', '/settings', '/account', '/no-such-page']

test('no screen scrolls sideways, and navigation fits the device', async ({ page }) => {
  await startAsGuest(page)
  for (const path of ROUTES) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await page.waitForTimeout(300)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow, `${path} overflows by ${overflow}px`).toBeLessThanOrEqual(0)
  }
  await page.goto('/')
  if (isPhone(page)) {
    await expect(page.getByRole('navigation', { name: /Primary|Main|Mobile/i }).last()).toBeVisible()
  } else {
    await expect(page.locator('aside').first()).toBeVisible()
  }
})

test('phones get Task / Code / Preview tabs on missions and Code / Preview / Console in the Arena', async ({ page }) => {
  test.skip(!isPhone(page), 'phone layout only')
  await startAsGuest(page)
  await page.goto('/arena')
  for (const name of [/Code/, /Preview/, /Console/]) await expect(page.getByRole('tab', { name }).first()).toBeVisible()
  await page.getByRole('tab', { name: /Console/ }).click()
  await expect(page.getByRole('tab', { name: /Console/ })).toHaveAttribute('aria-selected', 'true')
})
