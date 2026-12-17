import { useCallback, useSyncExternalStore } from 'react'

/** Whether a CSS media query matches, kept up to date (false where matchMedia is missing, e.g. tests). */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback((cb: () => void) => {
    const mq = window.matchMedia?.(query)
    mq?.addEventListener?.('change', cb)
    return () => mq?.removeEventListener?.('change', cb)
  }, [query])
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(query).matches ?? false, () => false)
}

export const PHONE_QUERY = '(max-width: 767px)'
export const COARSE_QUERY = '(pointer: coarse)'
