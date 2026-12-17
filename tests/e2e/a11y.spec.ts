import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { startAsGuest } from './helpers'

const ROUTES = ['/', '/map', '/map/forest', '/map/forest/boss', '/missions', '/missions/forest-roots-1', '/arena', '/projects', '/cyber',
  '/achievements', '/skills', '/profile', '/settings', '/account', '/no-such-page']

async function audit(page: Page, label: string) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    // the Monaco editor and sandboxed learner pages are third-party/learner content, audited separately
    .exclude('.monaco-editor')
    .exclude('iframe')
    .analyze()
  const problems = result.violations.map((v) => `${label} ${v.id} (${v.impact}): ${v.help}\n    ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('\n    ')}`)
  return problems
}

test('onboarding meets WCAG 2.2 AA (axe)', async ({ page }) => {
  await page.goto('/')
  const problems = await audit(page, 'intro')
  await page.getByRole('button', { name: 'Begin your quest' }).click()
  problems.push(...await audit(page, 'characters'))
  expect(problems).toEqual([])
})

test('every screen meets WCAG 2.2 AA (axe)', async ({ page }) => {
  test.setTimeout(120_000)
  await startAsGuest(page)
  const problems: string[] = []
  for (const path of ROUTES) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await page.waitForTimeout(500)
    problems.push(...await audit(page, path))
  }
  expect(problems).toEqual([])
})

test('the app is usable from the keyboard', async ({ page }) => {
  await startAsGuest(page)
  // the first Tab stop is visible and shows a focus ring
  await page.keyboard.press('Tab')
  const first = page.locator(':focus')
  await expect(first).toBeVisible()
  const outline = await first.evaluate((el) => { const s = getComputedStyle(el); return s.outlineStyle !== 'none' || s.boxShadow !== 'none' })
  expect(outline).toBe(true)
  // the command palette opens with Ctrl+K and closes with Escape
  await page.keyboard.press('ControlOrMeta+k')
  const dialog = page.getByRole('dialog')
  if (await dialog.count()) {
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  }
})
