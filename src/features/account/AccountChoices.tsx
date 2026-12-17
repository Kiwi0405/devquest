import { CheckCircle2, Cloud, Loader2, LogIn, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, ButtonLink } from '@/design/components/Button'
import type { PlayerProfile } from '@/data/types'
import { SupabaseRepository } from '@/data/supabaseRepository'
import { getCharacter } from '@/features/characters/characters'
import { usePlayer } from '@/features/player/PlayerContext'
import { useAccount } from './AccountContext'

/**
 * Shown on the first onboarding screen. Guests can sign in to an existing account. A signed-in learner whose account
 * has no character yet, but who played as a guest on this device, can bring that save into the account.
 */
export function AccountChoices() {
  const account = useAccount()
  const [guest, setGuest] = useState<PlayerProfile | null>(null)

  useEffect(() => {
    if (account.status !== 'member') return
    let alive = true
    account.deviceSave.getProfile().then((p) => alive && setGuest(p), () => {})
    return () => { alive = false }
  }, [account.status, account.deviceSave])

  if (!account.configured) return null
  if (account.status !== 'member') {
    return (
      <p className="mt-6 text-sm text-dim">
        Already have an account? <ButtonLink to="/account" variant="ghost" size="sm" icon={<LogIn size={15} />} className="ml-1 align-middle">Sign in</ButtonLink>
      </p>
    )
  }
  return (
    <div className="mt-8 w-full max-w-md text-left">
      <p className="flex items-center justify-center gap-2 text-sm text-dim">
        <Cloud size={15} className="text-neon-cyan" /> Signed in as <b className="truncate text-ink">{account.user?.email ?? 'your account'}</b>
      </p>
      {guest && <ImportCard guest={guest} />}
    </div>
  )
}

function ImportCard({ guest }: { guest: PlayerProfile }) {
  const { repository, deviceSave } = useAccount()
  const { reload } = usePlayer()
  const [state, setState] = useState<{ phase: 'idle' | 'working' | 'done' | 'error'; message?: string; profileCreated?: boolean }>({ phase: 'idle' })
  const save = deviceSave.exportForImport()
  const character = getCharacter(guest.characterId)

  async function run() {
    if (!(repository instanceof SupabaseRepository)) return
    const created = state.profileCreated === true
    setState({ phase: 'working', profileCreated: created })
    try {
      if (!created) await repository.createProfile({ nickname: guest.nickname, characterId: guest.characterId })
      setState({ phase: 'working', profileCreated: true })
      const result = await repository.importGuestProgress({ missions: save.missions, bosses: save.bosses })
      let projects = 0
      for (const p of save.projects.slice(0, 50)) {
        try {
          await repository.createProject({ name: p.name, template: p.template, files: p.files })
          projects++
        } catch { /* a project that no longer fits the rules is left on the device */ }
      }
      setState({
        phase: 'done', profileCreated: true,
        message: `${result.imported} cleared ${result.imported === 1 ? 'challenge' : 'challenges'} and ${projects} ${projects === 1 ? 'project' : 'projects'} are now in your account.`
          + (result.skipped ? ` ${result.skipped} couldn't be verified against the mission order and were left out.` : ''),
      })
    } catch (err) {
      setState((s) => ({ phase: 'error', profileCreated: s.profileCreated, message: err instanceof Error ? err.message : 'The import failed.' }))
    }
  }

  return (
    <div className="panel-raised mt-4 p-5">
      <p className="font-semibold text-ink">Bring your guest save?</p>
      <p className="mt-1 text-sm text-dim">
        This browser has <b className="text-ink">{guest.nickname}</b> ({character.name}) with {save.missions.length} cleared {save.missions.length === 1 ? 'mission' : 'missions'}
        {save.bosses.length ? ` and ${save.bosses.length} ${save.bosses.length === 1 ? 'boss' : 'bosses'}` : ''}
        {save.projects.length ? `, plus ${save.projects.length} ${save.projects.length === 1 ? 'project' : 'projects'}` : ''}.
        DevQuest's server replays it through the game rules and awards the XP itself.
      </p>
      {state.phase === 'done' ? (
        <div role="status" className="mt-4">
          <p className="flex items-start gap-2 text-sm text-ink"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-neon-green" /> {state.message}</p>
          <Button className="mt-4" onClick={() => void reload()}>Enter DevQuest</Button>
        </div>
      ) : (
        <>
          {state.phase === 'error' && <p role="alert" className="mt-3 text-sm text-[#ff8a9a]">{state.message}</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            <Button onClick={() => void run()} disabled={state.phase === 'working'} icon={state.phase === 'working' ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}>
              {state.phase === 'working' ? 'Bringing it over…' : state.phase === 'error' ? 'Try again' : 'Import my guest save'}
            </Button>
            {state.profileCreated && state.phase === 'error' && (
              <Button variant="ghost" onClick={() => void reload()}>Continue without it</Button>
            )}
          </div>
          {!state.profileCreated && <p className="mt-3 text-xs text-dim">Or start fresh below. The guest save stays on this device either way.</p>}
        </>
      )}
    </div>
  )
}
