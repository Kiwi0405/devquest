import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/** Scrolls to the element named by the URL's #fragment once the page has rendered (links like /settings#install). */
export function useScrollToHash() {
  const { hash } = useLocation()
  useEffect(() => {
    if (!hash) return
    const el = document.getElementById(decodeURIComponent(hash.slice(1)))
    el?.scrollIntoView({ block: 'start' })
  }, [hash])
}
