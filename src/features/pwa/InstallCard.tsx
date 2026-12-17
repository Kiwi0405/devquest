import { CheckCircle2, Download, Share, SquarePlus, WifiOff } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/design/components/Button'
import { isAppleMobile, promptInstall, usePwa } from './pwaStore'

/** Install DevQuest as an app, and what works offline. Lives in Settings. */
export function InstallCard() {
  const pwa = usePwa()
  const [note, setNote] = useState<string | null>(null)
  const apple = isAppleMobile()

  return (
    <div className="space-y-4">
      {pwa.installed ? (
        <p className="flex items-start gap-2 text-sm text-ink"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-neon-green" /> You're using the installed DevQuest app.</p>
      ) : pwa.canPrompt ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button icon={<Download size={16} />} onClick={async () => {
            const ok = await promptInstall()
            setNote(ok ? 'Installed. Open DevQuest from your home screen or app list.' : 'Not installed. You can install it any time from here.')
          }}>Install DevQuest</Button>
          <p className="text-sm text-dim">Opens full-screen from your home screen or dock, and works offline.</p>
        </div>
      ) : apple ? (
        <div>
          <p className="text-sm text-ink">Add DevQuest to your home screen:</p>
          <ol className="mt-2 space-y-1.5 text-sm text-dim">
            <li className="flex items-center gap-2"><span className="font-mono text-neon-cyan">1</span> Tap <Share size={15} className="text-ink" aria-label="Share" /> <strong className="font-medium text-ink">Share</strong> in Safari's toolbar.</li>
            <li className="flex items-center gap-2"><span className="font-mono text-neon-cyan">2</span> Choose <SquarePlus size={15} className="text-ink" aria-hidden /> <strong className="font-medium text-ink">Add to Home Screen</strong>, then <strong className="font-medium text-ink">Add</strong>.</li>
          </ol>
        </div>
      ) : (
        <p className="text-sm text-dim">
          To install DevQuest, open it in Chrome, Edge or Samsung Internet and use <strong className="font-medium text-ink">Install app</strong> in the
          browser menu (on Safari for Mac: <strong className="font-medium text-ink">File → Add to Dock</strong>). The button appears here when your browser offers it.
        </p>
      )}
      {note && <p role="status" className="text-sm text-dim">{note}</p>}

      <div className="rounded-xl border border-line bg-void/30 p-3.5">
        <p className="flex items-center gap-2 text-sm font-medium text-ink"><WifiOff size={16} className={pwa.offlineReady ? 'text-neon-green' : 'text-dim'} />
          {pwa.offlineReady ? 'Offline learning is ready on this device' : 'Offline learning'}
        </p>
        <p className="mt-1 text-xs text-dim">
          {pwa.offlineReady
            ? 'Every lesson, quiz, coding mission, boss battle and the Code Arena open without a connection. Copilot and signing in need the internet.'
            : import.meta.env.PROD
              ? 'Preparing the offline copy… it finishes in the background after your first visit.'
              : 'Offline mode runs in the published app (it is off while developing).'}
        </p>
      </div>
    </div>
  )
}
