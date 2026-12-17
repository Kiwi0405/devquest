import { Check, Loader2, Pencil, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/design/components/Button'
import { Dialog } from '@/design/components/Dialog'
import { Panel, SectionTitle } from '@/design/components/Panel'
import { CharacterAvatar } from '@/features/characters/CharacterAvatar'
import { CharacterDossier, CharacterGrid } from '@/features/characters/CharacterPicker'
import { getCharacter } from '@/features/characters/characters'
import { usePlayer, useProfile, useRepository } from '@/features/player/PlayerContext'
import { InstallCard } from '@/features/pwa/InstallCard'
import { useScrollToHash } from '@/lib/useScrollToHash'
import { levelForXp, rankForLevel } from '@/game/levels'
import { cn } from '@/lib/cn'
import { NICKNAME_MAX, validateNickname } from '@/lib/validation'

export function SettingsPage() {
  useScrollToHash()
  const profile = useProfile()
  const { settings, updateProfile, updateSettings, resetAll } = usePlayer()
  const onAccount = useRepository().kind === 'account'
  const navigate = useNavigate()
  const tier = rankForLevel(levelForXp(profile.xp)).tier
  const character = getCharacter(profile.characterId)

  const [pickerOpen, setPickerOpen] = useState(false)
  const [draftCharacter, setDraftCharacter] = useState(profile.characterId)
  const [nickname, setNickname] = useState(profile.nickname)
  const [nickStatus, setNickStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [nickError, setNickError] = useState<string | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [resetError, setResetError] = useState<string | null>(null)

  const saveNickname = async (e: React.FormEvent) => {
    e.preventDefault()
    const v = validateNickname(nickname)
    if (!v.ok) { setNickError(v.error); return }
    setNickError(null)
    setNickStatus('saving')
    try {
      await updateProfile({ nickname: v.value })
      setNickname(v.value)
      setNickStatus('saved')
      setTimeout(() => setNickStatus('idle'), 2000)
    } catch (err) {
      setNickError(err instanceof Error ? err.message : 'Could not save.')
      setNickStatus('idle')
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="eyebrow">System</p>
        <h1 className="mt-1 text-3xl font-bold">Settings</h1>
      </header>

      <Panel className="p-5 sm:p-6">
        <SectionTitle eyebrow="Identity" title="Character" />
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <CharacterAvatar character={character} tier={tier} className="aspect-[5/6] w-32 shrink-0 rounded-xl" />
          <div className="flex-1"><CharacterDossier character={character} compact /></div>
        </div>
        <Button variant="secondary" className="mt-5" onClick={() => { setDraftCharacter(profile.characterId); setPickerOpen(true) }}>
          Change character
        </Button>
      </Panel>

      <Panel className="p-5 sm:p-6">
        <SectionTitle eyebrow="Identity" title="Nickname" />
        <form onSubmit={saveNickname} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="flex-1">
            <label htmlFor="settings-nick" className="sr-only">Nickname</label>
            <input
              id="settings-nick"
              value={nickname}
              maxLength={NICKNAME_MAX + 5}
              onChange={(e) => { setNickname(e.target.value); setNickError(null) }}
              aria-invalid={!!nickError}
              aria-describedby="settings-nick-help"
              className={cn('h-11 w-full rounded-xl border bg-void/60 px-3 text-ink focus:outline-none', nickError ? 'border-neon-red/70' : 'border-line-strong focus:border-neon-cyan/70')}
            />
            <p id="settings-nick-help" className={cn('mt-1.5 text-xs', nickError ? 'text-[#ff8a9a]' : 'text-faint')}>
              {nickError ?? `3 to ${NICKNAME_MAX} characters.`}
            </p>
          </div>
          <Button type="submit" variant="secondary" disabled={nickStatus === 'saving' || nickname.trim() === profile.nickname}
            icon={nickStatus === 'saving' ? <Loader2 size={16} className="animate-spin" /> : nickStatus === 'saved' ? <Check size={16} /> : <Pencil size={16} />}>
            {nickStatus === 'saved' ? 'Saved' : 'Save'}
          </Button>
        </form>
      </Panel>

      <Panel className="p-5 sm:p-6">
        <SectionTitle eyebrow="Experience" title="Motion & effects" />
        <div className="space-y-4">
          <Toggle
            label="Reduce motion"
            hint="Turns off page transitions and animated effects. Your device setting is always respected too."
            checked={settings.reduceMotion}
            onChange={(v) => void updateSettings({ reduceMotion: v })}
          />
          <Toggle
            label="Ambient particles"
            hint="Drifting particles in the background."
            checked={settings.ambientEffects}
            onChange={(v) => void updateSettings({ ambientEffects: v })}
          />
        </div>
      </Panel>

      <div id="install" className="scroll-mt-24">
        <Panel className="p-5 sm:p-6">
          <SectionTitle eyebrow="App" title="Install & offline" />
          <InstallCard />
        </Panel>
      </div>

      <Panel className="border-neon-red/30 p-5 sm:p-6">
        <SectionTitle eyebrow="Danger zone" title="Reset save data" />
        <p className="text-sm text-dim">
          {onAccount
            ? 'Deletes your character and everything in your account: progress, XP, coins, achievements, projects, drafts and Copilot conversations. Your sign-in stays. This cannot be undone.'
            : 'Deletes your character, nickname and all progress stored on this device. This cannot be undone.'}
        </p>
        <Button variant="danger" className="mt-4" icon={<RotateCcw size={16} />} onClick={() => { setConfirmText(''); setResetOpen(true) }}>
          Reset everything
        </Button>
      </Panel>

      <Dialog open={pickerOpen} onClose={() => setPickerOpen(false)} title="Change character" description="Your progress stays exactly as it is.">
        <CharacterGrid value={draftCharacter} onChange={setDraftCharacter} />
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setPickerOpen(false)}>Cancel</Button>
          <Button
            disabled={draftCharacter === profile.characterId}
            onClick={async () => { await updateProfile({ characterId: draftCharacter }); setPickerOpen(false) }}
          >
            Play as {getCharacter(draftCharacter).name}
          </Button>
        </div>
      </Dialog>

      <Dialog open={resetOpen} onClose={() => setResetOpen(false)} title={onAccount ? 'Reset your account save?' : 'Reset all save data?'} className="w-[min(460px,calc(100vw-24px))]">
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            if (confirmText !== 'RESET') return
            setResetError(null)
            try {
              await resetAll()
              navigate('/onboarding', { replace: true })
            } catch (err) {
              setResetError(err instanceof Error ? err.message : 'The reset failed. Try again.')
            }
          }}
        >
          <label htmlFor="reset-confirm" className="text-sm text-dim">Type <b className="font-mono text-ink">RESET</b> to confirm.</label>
          <input id="reset-confirm" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off"
            className="mt-2 h-11 w-full rounded-xl border border-line-strong bg-void/60 px-3 font-mono text-ink focus:border-neon-red/70 focus:outline-none" />
          {resetError && <p role="alert" className="mt-3 text-sm text-[#ff8a9a]">{resetError}</p>}
          <div className="mt-5 flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button type="submit" variant="danger" disabled={confirmText !== 'RESET'}>Delete my save</Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange(v: boolean): void }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4">
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        <span className="block text-xs text-dim">{hint}</span>
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-6 w-11 rounded-full bg-white/10 transition-colors peer-checked:bg-neon-cyan/80 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-neon-cyan" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-ink transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  )
}
