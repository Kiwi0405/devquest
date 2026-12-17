import { Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/design/components/Button'
import { LogoMark } from '@/design/components/Logo'
import { SupabaseRepository } from '@/data/supabaseRepository'
import { PlayerProvider } from '@/features/player/PlayerContext'
import { useAccount } from './AccountContext'

/** Opens the right save (device or account) and remounts the player state whenever the account changes. */
export function SaveBoot({ children }: { children: ReactNode }) {
  const { repository, status, error, retry, continueAsGuest } = useAccount()
  if (status === 'error') {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center" role="alert">
        <div className="max-w-md">
          <h1 className="text-2xl font-bold">Your account didn't open</h1>
          <p className="mt-2 text-dim">{error}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button onClick={retry}>Try again</Button>
            <Button variant="ghost" onClick={continueAsGuest}>Play as a guest on this device</Button>
          </div>
        </div>
      </div>
    )
  }
  if (!repository) {
    return (
      <div className="grid min-h-dvh place-items-center" role="status">
        <div className="flex flex-col items-center gap-4 text-dim">
          <LogoMark className="h-14 w-14 animate-pulse" />
          <span className="flex items-center gap-2 text-sm"><Loader2 size={16} className="animate-spin" /> Opening your account…</span>
        </div>
      </div>
    )
  }
  const key = repository instanceof SupabaseRepository ? `account:${repository.userId}` : 'device'
  return <PlayerProvider key={key} repository={repository}>{children}</PlayerProvider>
}
