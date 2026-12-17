import { expect, type Page } from '@playwright/test'
import type { Files } from '@/curriculum/content'
import { getMissionContent } from '@/curriculum/missionContent'

export const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1280) < 768

/** Collects page errors and console errors (CSP violations included) so a test can assert there were none. */
export function watchErrors(page: Page, ignore: RegExp[] = []) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() !== 'error') return
    const text = m.text()
    if (ignore.some((r) => r.test(text))) return
    errors.push(`console: ${text}`)
  })
  return errors
}

/** Plays through onboarding as a guest and lands on the dashboard. */
export async function startAsGuest(page: Page, nickname = 'Tester') {
  await page.goto('/')
  await page.getByRole('button', { name: 'Begin your quest' }).click()
  await page.getByRole('radio', { name: /Raven/ }).click()
  await page.getByRole('button', { name: /Play as Raven/ }).click()
  await page.getByLabel('Player nickname').fill(nickname)
  await page.getByRole('button', { name: 'Enter the Command Center' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByText(nickname).filter({ visible: true }).first()).toBeVisible()
}

/** Replaces the code in the active editor file: Monaco on desktop, the textarea editor on touch screens. */
export async function setCode(page: Page, file: 'index.html' | 'styles.css' | 'script.js', code: string) {
  const tab = page.getByRole('tab', { name: file, exact: true })
  if (await tab.count()) await tab.click()
  const editor = page.getByLabel(`Code editor: ${file}`)
  await expect(editor).toBeAttached({ timeout: 20_000 })
  if (await editor.evaluate((el) => !!el.closest('.monaco-editor'))) {
    await page.locator('.monaco-editor').first().click()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.press('Delete')
    await page.keyboard.insertText(code)
  } else {
    await editor.fill(code)
  }
}

async function enterFiles(page: Page, files: Files) {
  const phone = isPhone(page)
  if (phone) await page.getByRole('tab', { name: /Code/ }).click()
  if (files.html) await setCode(page, 'index.html', files.html)
  if (files.css && await page.getByRole('tab', { name: 'styles.css', exact: true }).count()) await setCode(page, 'styles.css', files.css)
  if (files.js && await page.getByRole('tab', { name: 'script.js', exact: true }).count()) await setCode(page, 'script.js', files.js)
  if (phone) await page.getByRole('tab', { name: /Task/ }).click()
}

/** Plays every step of a mission with its authored answers and completes it. */
export async function clearMission(page: Page, missionId: string) {
  const content = getMissionContent(missionId)
  if (!content) throw new Error(`no content for ${missionId}`)
  await page.goto(`/missions/${missionId}`)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  for (const [i, step] of content.steps.entries()) {
    if (step.kind === 'quiz') {
      const groups = page.locator('fieldset')
      for (const [q, question] of step.questions.entries()) {
        await groups.nth(q).getByLabel(question.options[question.answer], { exact: true }).check()
      }
      await page.getByRole('button', { name: 'Check answers' }).click()
      await expect(page.getByText(/Passed with/)).toBeVisible()
    } else if (step.kind === 'code') {
      await enterFiles(page, step.solution)
      await page.getByRole('button', { name: 'Run checks' }).click()
      await expect(page.getByText('All checks passed').first()).toBeVisible({ timeout: 20_000 })
    }
    if (i < content.steps.length - 1) await page.getByRole('button', { name: 'Continue' }).click()
  }
  await page.getByRole('button', { name: 'Complete mission' }).click()
  await expect(page.getByText('Mission cleared')).toBeVisible({ timeout: 20_000 })
}

/** Answers the concept and quiz steps of a mission and stops at its first code step (left as the starter). */
export async function playUntilCodeStep(page: Page, missionId: string) {
  const content = getMissionContent(missionId)
  if (!content) throw new Error(`no content for ${missionId}`)
  await page.goto(`/missions/${missionId}`)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  for (const step of content.steps) {
    if (step.kind === 'code') return
    if (step.kind === 'quiz') {
      const groups = page.locator('fieldset')
      for (const [q, question] of step.questions.entries()) await groups.nth(q).getByLabel(question.options[question.answer], { exact: true }).check()
      await page.getByRole('button', { name: 'Check answers' }).click()
      await expect(page.getByText(/Passed with/)).toBeVisible()
    }
    await page.getByRole('button', { name: 'Continue' }).click()
  }
}
