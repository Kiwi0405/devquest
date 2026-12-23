import { expect, test } from '@playwright/test'
import { isPhone, playUntilCodeStep, startAsGuest, watchErrors } from './helpers'

test.describe('security', () => {
  test('pages are served with the production security headers', async ({ request }) => {
    for (const path of ['/', '/missions/forest-roots-1', '/arena']) {
      const res = await request.get(path)
      expect(res.status()).toBe(200)
      const h = res.headers()
      expect(h['content-security-policy']).toContain("frame-ancestors 'none'")
      expect(h['content-security-policy']).toContain("object-src 'none'")
      expect(h['content-security-policy']).not.toContain('unsafe-eval')
      expect(h['x-content-type-options']).toBe('nosniff')
      expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin')
      expect(h['cross-origin-opener-policy']).toBe('same-origin')
    }
  })

  test('the app runs under its CSP without violations', async ({ page }) => {
    const errors = watchErrors(page)
    await startAsGuest(page)
    for (const path of ['/map', '/missions', '/missions/forest-roots-1', '/arena', '/cyber', '/achievements', '/skills', '/profile', '/projects', '/settings']) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    }
    await page.goto('/arena')
    await expect(page.locator('iframe[sandbox="allow-scripts"]')).toBeAttached()
    await page.waitForTimeout(1500) // let the editor and the first run finish
    expect(errors.filter((e) => /Content Security Policy|Refused to/i.test(e))).toEqual([])
    expect(errors).toEqual([])
  })

  test('learner code runs isolated from the app, its storage and the network', async ({ page }) => {
    // anything that actually reached the server would produce a response
    const reached: string[] = []
    page.on('response', (r) => { if (r.url().includes('e2e-canary')) reached.push(r.url()) })
    await startAsGuest(page)
    await page.evaluate(() => localStorage.setItem('devquest:e2e-secret', 'app-only'))
    await page.goto('/arena')

    const frameEl = page.locator('iframe[title="Live preview of your page"], iframe[title="Script sandbox"]').first()
    await expect(frameEl).toBeAttached()
    expect(await frameEl.getAttribute('sandbox')).toBe('allow-scripts') // never allow-same-origin
    const probeInSandbox = async () => {
      const frame = page.frames().find((f) => f.parentFrame() === page.mainFrame() && f.url().startsWith('about:srcdoc'))
      if (!frame) throw new Error('no sandbox frame yet')
      return frame.evaluate(async () => {
      const attempt = (fn: () => unknown) => { try { return { ok: true, value: String(fn()) } } catch (e) { return { ok: false, value: (e as Error).name } } }
      const net = async (fn: () => Promise<unknown>) => { try { await fn(); return 'reached' } catch { return 'blocked' } }
      const xhr = () => new Promise((resolve, reject) => {
        const x = new XMLHttpRequest(); x.open('GET', 'http://127.0.0.1:4173/e2e-canary-xhr')
        x.onload = resolve; x.onerror = reject; x.send()
      })
      return {
        origin: self.origin,
        parentDocument: attempt(() => window.parent.document.title),
        topLocation: attempt(() => window.top!.location.href),
        cookie: attempt(() => document.cookie),
        appStorage: attempt(() => window.localStorage.getItem('devquest:e2e-secret')),
        xhr: await net(xhr),
        image: await new Promise((r) => { const i = new Image(); i.onload = () => r('reached'); i.onerror = () => r('blocked'); i.src = 'http://127.0.0.1:4173/e2e-canary-img.png' }),
      }
      })
    }
    // the Arena re-runs (and replaces) the frame shortly after loading: retry if it was swapped mid-probe
    let probe: Awaited<ReturnType<typeof probeInSandbox>> | undefined
    for (let attempt = 0; attempt < 5 && !probe; attempt++) {
      await page.waitForTimeout(800)
      probe = await probeInSandbox().catch(() => undefined)
    }
    if (!probe) throw new Error('could not reach the sandbox frame')
    expect(probe.origin).toBe('null') // opaque origin
    expect(probe.parentDocument.ok).toBe(false)
    expect(probe.topLocation.ok).toBe(false)
    expect(probe.cookie.ok).toBe(false)
    // localStorage is either refused or the runtime's in-memory mock: never the app's real storage
    expect(probe.appStorage.ok && probe.appStorage.value === 'app-only').toBe(false)
    expect(probe.xhr).toBe('blocked')
    expect(probe.image).toBe('blocked')
    expect(reached).toEqual([])
  })

  test('mission previews and the HTML/CSS checker never combine scripts with the app origin', async ({ page }) => {
    await startAsGuest(page)
    await playUntilCodeStep(page, 'forest-roots-1')
    if (isPhone(page)) await page.getByRole('tab', { name: /Preview/ }).click()
    await expect(page.locator('iframe').first()).toBeAttached()
    await page.getByRole('button', { name: 'Run checks' }).click()
    const sandboxes = await page.locator('iframe').evaluateAll((els) => els.map((el) => el.getAttribute('sandbox')))
    expect(sandboxes.length).toBeGreaterThan(0)
    for (const sandbox of sandboxes) {
      expect(sandbox).not.toBeNull()
      expect(sandbox!.includes('allow-same-origin') && sandbox!.includes('allow-scripts')).toBe(false)
    }
  })
})
