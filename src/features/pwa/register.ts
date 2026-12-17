import { pwaRegistered } from './pwaStore'

let warmed = false
/** Once the app is stored offline, also fetch the desktop editor (it is cached on first use, not precached). */
function warm() {
  if (warmed || !navigator.onLine) return
  warmed = true
  void import('@/features/editor/warm').then((m) => m.warmDesktopEditor()).catch(() => {})
}

/**
 * Registers the service worker (production builds only; the hosted preview can't run one).
 * New versions wait until the learner chooses to reload, so an update never interrupts a mission.
 */
export async function registerServiceWorker() {
  if (!import.meta.env.PROD || import.meta.env.VITE_HASH_ROUTER === '1' || !('serviceWorker' in navigator)) return
  try {
    const { registerSW } = await import('virtual:pwa-register')
    const update = registerSW({
      immediate: true,
      onOfflineReady: () => { pwaRegistered({ offlineReady: true }); warm() },
      onNeedRefresh: () => pwaRegistered({ needRefresh: true }),
      onRegisteredSW(_url, registration) {
        if (navigator.serviceWorker.controller) { pwaRegistered({ offlineReady: true }); warm() }
        // look for a new version every hour while the app stays open
        if (registration) window.setInterval(() => { void registration.update().catch(() => {}) }, 60 * 60 * 1000)
      },
    })
    pwaRegistered({ update: () => update(true) })
  } catch {
    // no service worker (private mode, blocked by the browser): the app still works online
  }
}
