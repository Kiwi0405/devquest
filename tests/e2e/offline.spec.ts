import { expect, test } from '@playwright/test'
import { startAsGuest } from './helpers'

test('after the first visit the whole app works offline', async ({ page, context }) => {
  await startAsGuest(page, 'Offliner')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('Offliner').filter({ visible: true }).first()).toBeVisible()
  await page.goto('/missions/forest-roots-1')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.goto('/cyber')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.goto('/arena')
  await expect(page.locator('.monaco-editor, textarea').first()).toBeVisible({ timeout: 20_000 })
  await context.setOffline(false)
})
