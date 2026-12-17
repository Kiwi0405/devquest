import { expect, test } from '@playwright/test'
import { isPhone, startAsGuest } from './helpers'

test('Copilot explains clearly when it is not connected, and the Arena keeps working', async ({ page }) => {
  await startAsGuest(page)
  await page.goto('/arena')
  if (isPhone(page)) {
    await page.getByRole('button', { name: 'Options' }).click()
    await page.getByRole('button', { name: /Ask Copilot/ }).click()
  } else {
    await page.getByRole('button', { name: 'Copilot', exact: true }).click()
  }
  const panel = page.locator('#copilot-panel')
  await expect(panel.getByText('Copilot is resting')).toBeVisible()
  await expect(panel.getByText(/isn't connected to its server/)).toBeVisible()
  await expect(panel.getByLabel('Ask Copilot')).toBeDisabled()
  await page.getByRole('button', { name: 'Close Copilot' }).click()
  await expect(page.getByRole('button', { name: 'Run', exact: true })).toBeEnabled()
})
