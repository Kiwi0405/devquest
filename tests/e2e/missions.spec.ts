import { expect, test } from '@playwright/test'
import { clearMission, isPhone, playUntilCodeStep, startAsGuest, watchErrors } from './helpers'

test.describe('missions, XP and unlocking (guest save)', () => {
  test('clearing a mission awards XP, saves it and opens the next mission', async ({ page }) => {
    const errors = watchErrors(page)
    await startAsGuest(page)

    // order rule: the second mission is locked until the first is cleared
    await page.goto('/missions/forest-roots-2')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('is locked')
    await expect(page.getByText(/Clear “.+” first/)).toBeVisible()

    await clearMission(page, 'forest-roots-1')
    await expect(page.getByText(/\+\s*50\s*XP/).first()).toBeVisible()

    // the XP survives a reload (device save) and shows on the profile
    await page.goto('/profile')
    await page.reload()
    await expect(page.getByText(/50\s*XP/).first()).toBeVisible()

    await page.goto('/missions/forest-roots-2')
    await expect(page.getByRole('heading', { level: 1 })).not.toContainText('is locked')
    expect(errors).toEqual([])
  })

  test('later worlds stay locked until the previous boss is defeated', async ({ page }) => {
    await startAsGuest(page)
    await page.goto('/missions/city-syntax-1')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('is locked')
    await expect(page.getByText(/opens once you defeat/)).toBeVisible()
    await page.goto('/map/city/boss')
    await expect(page.getByText(/locked|defeat|Clear/i).first()).toBeVisible()
  })

  test('the starter code does not pass, so the mission cannot be completed without solving it', async ({ page }) => {
    await startAsGuest(page)
    await playUntilCodeStep(page, 'forest-roots-1')
    if (isPhone(page)) await page.getByRole('tab', { name: /Task/ }).click()
    await page.getByRole('button', { name: 'Run checks' }).click()
    await expect(page.getByText(/^[0-9]+\/[0-9]+$/).first()).toBeVisible({ timeout: 20_000 })
    await expect(page.getByText('All checks passed')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Complete mission' })).toBeDisabled()
  })
})
