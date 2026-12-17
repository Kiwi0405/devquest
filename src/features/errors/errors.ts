/** A lazy chunk that no longer exists on the server (a new version was deployed while this tab was open), or no connection. */
export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error ?? '')
  return /dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk .* failed|module script failed/i.test(message)
}

const RELOAD_KEY = 'devquest:chunk-reload'

/**
 * After a deploy, the first click into a screen whose old chunk is gone fails once. Reloading picks up the new version.
 * Reload at most once per minute so a real outage can't cause a reload loop.
 */
export function reloadOnceForNewVersion(now = Date.now()): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0)
    if (now - last < 60_000) return false
    sessionStorage.setItem(RELOAD_KEY, String(now))
  } catch {
    return false
  }
  window.location.reload()
  return true
}

/** Words a learner can act on; never a stack trace. */
export function describeError(error: unknown): string {
  if (isChunkLoadError(error)) {
    return typeof navigator !== 'undefined' && navigator.onLine === false
      ? "This screen isn't stored on this device yet, and you're offline. Reconnect, then try again."
      : 'DevQuest was updated while this page was open. Reload to get the new version.'
  }
  return 'Something went wrong on this screen. Your progress is saved; try again, or go back to the dashboard.'
}
