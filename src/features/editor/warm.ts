/** Desktops (fine pointer, wide screen) get Monaco; touch screens get the lightweight editor. */
export const DESKTOP_EDITOR_QUERY = '(pointer: fine) and (min-width: 768px)'

/** Downloads Monaco and its HTML/CSS/JS support in the background on desktops, so the full editor also works offline. */
export function warmDesktopEditor() {
  if (!window.matchMedia(DESKTOP_EDITOR_QUERY).matches) return
  const idle = (window as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 3000))
  idle(() => { void import('./MonacoEditor').then((m) => m.warmUp()).catch(() => {}) })
}
