import { useSyncExternalStore } from 'react'

/**
 * Installable-app state, shared by the update toast, the install card and the offline indicator.
 * The browser fires `beforeinstallprompt` once, early, so this module listens from the moment it is imported (main.tsx).
 */

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export interface PwaState {
  /** A service worker controls (or is installing for) this page: lessons are stored for offline use. */
  offlineReady: boolean
  /** A newer version has been downloaded and waits for a reload. */
  needRefresh: boolean
  /** The browser offers its own install prompt (Chrome, Edge, Android). */
  canPrompt: boolean
  /** Running as the installed app. */
  installed: boolean
  online: boolean
}

let state: PwaState = {
  offlineReady: false,
  needRefresh: false,
  canPrompt: false,
  installed: typeof window !== 'undefined' && isStandalone(),
  online: typeof navigator === 'undefined' ? true : navigator.onLine !== false,
}
const listeners = new Set<() => void>()
let deferredPrompt: BeforeInstallPromptEvent | null = null
let applyUpdate: (() => Promise<void>) | null = null

function set(patch: Partial<PwaState>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

export function subscribePwa(cb: () => void) {
  listeners.add(cb)
  return () => { listeners.delete(cb) }
}
export const getPwaState = () => state

export function usePwa(): PwaState {
  return useSyncExternalStore(subscribePwa, getPwaState, getPwaState)
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault() // we show our own button instead of the browser's mini-infobar
    deferredPrompt = e as BeforeInstallPromptEvent
    set({ canPrompt: true })
  })
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    set({ canPrompt: false, installed: true })
  })
  window.addEventListener('online', () => set({ online: true }))
  window.addEventListener('offline', () => set({ online: false }))
  window.matchMedia?.('(display-mode: standalone)').addEventListener?.('change', () => set({ installed: isStandalone() }))
}

/** Shows the browser's install dialog. Resolves true if the learner installed DevQuest. */
export async function promptInstall(): Promise<boolean> {
  const e = deferredPrompt
  if (!e) return false
  deferredPrompt = null
  set({ canPrompt: false })
  await e.prompt()
  const choice = await e.userChoice
  return choice.outcome === 'accepted'
}

/** Called by the service worker registration (register.ts). */
export function pwaRegistered(handlers: { offlineReady?: boolean; needRefresh?: boolean; update?: () => Promise<void> }) {
  if (handlers.update) applyUpdate = handlers.update
  const patch: Partial<PwaState> = {}
  if (handlers.offlineReady) patch.offlineReady = true
  if (handlers.needRefresh) patch.needRefresh = true
  if (Object.keys(patch).length) set(patch)
}

export async function reloadForUpdate() {
  if (applyUpdate) await applyUpdate()
  else window.location.reload()
}

export function dismissUpdate() {
  set({ needRefresh: false })
}

export function isStandalone(): boolean {
  return window.matchMedia?.('(display-mode: standalone)').matches === true || (navigator as { standalone?: boolean }).standalone === true
}

/** iPhone and iPad Safari never show an install prompt: learners use Share → Add to Home Screen. */
export function isAppleMobile(): boolean {
  const ua = navigator.userAgent
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
}
