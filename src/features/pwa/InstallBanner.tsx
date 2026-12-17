import { Download, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/design/components/Button'
import { isAppleMobile, promptInstall, usePwa } from './pwaStore'

const DISMISSED = 'devquest:install-banner-dismissed'

function wasDismissed() {
  try { return localStorage.getItem(DISMISSED) === '1' } catch { return false }
}

/**
 * Phones and tablets only: a one-line invitation to install DevQuest, shown when the browser can install it (or on
 * iPhone/iPad Safari, where it links to the steps in Settings). Dismissing hides it for good; Settings keeps the option.
 */
export function InstallBanner() {
  const pwa = usePwa()
  const [hidden, setHidden] = useState(wasDismissed)
  if (hidden || pwa.installed || !(pwa.canPrompt || isAppleMobile())) return null
  function dismiss() {
    try { localStorage.setItem(DISMISSED, '1') } catch { /* private mode: hide for this visit */ }
    setHidden(true)
  }
  return (
    <aside aria-label="Install DevQuest" className="flex items-center gap-3 rounded-xl border border-neon-purple/40 bg-neon-purple/10 p-3 lg:hidden">
      <Download size={20} className="shrink-0 text-[#c3a2ff]" aria-hidden />
      <p className="min-w-0 flex-1 text-sm text-ink">Install DevQuest for full-screen play that works offline.</p>
      {pwa.canPrompt
        ? <Button size="sm" onClick={() => void promptInstall()}>Install</Button>
        : <Link to="/settings#install" className="shrink-0 text-sm font-semibold text-neon-cyan underline-offset-4 hover:underline">How</Link>}
      <button type="button" onClick={dismiss} aria-label="Hide the install suggestion" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-dim hover:bg-raised hover:text-ink">
        <X size={16} />
      </button>
    </aside>
  )
}
