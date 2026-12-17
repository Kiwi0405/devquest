import { ArrowLeft, ArrowRight, Loader2, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Button } from '@/design/components/Button'
import { Chip } from '@/design/components/Chip'
import { Logo, LogoMark } from '@/design/components/Logo'
import { CharacterAvatar } from '@/features/characters/CharacterAvatar'
import { CharacterDossier, CharacterGrid } from '@/features/characters/CharacterPicker'
import { DEFAULT_CHARACTER_ID, getCharacter } from '@/features/characters/characters'
import { AccountChoices } from '@/features/account/AccountChoices'
import { usePlayer } from '@/features/player/PlayerContext'
import { RANKS } from '@/game/levels'
import { NICKNAME_MAX, validateNickname } from '@/lib/validation'
import { cn } from '@/lib/cn'

type Step = 'intro' | 'character' | 'name'
const STEPS: Step[] = ['intro', 'character', 'name']

export function OnboardingPage() {
  const { createProfile } = usePlayer()
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>('intro')
  const [characterId, setCharacterId] = useState(DEFAULT_CHARACTER_ID)
  const [previewTier, setPreviewTier] = useState(0)
  const [nickname, setNickname] = useState('')
  const [touched, setTouched] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const character = getCharacter(characterId)
  const nick = validateNickname(nickname)
  const stepIndex = STEPS.indexOf(step)

  const finish = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!nick.ok) return
    setSubmitting(true)
    setSubmitError(null)
    try {
      await createProfile({ nickname: nick.value, characterId })
      navigate('/', { replace: true })
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not save your character. Try again.')
      setSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-5 py-4 sm:px-8">
        <Logo />
        {step !== 'intro' && (
          <ol className="flex items-center gap-2" aria-label="Onboarding progress">
            {STEPS.slice(1).map((s, i) => (
              <li key={s} aria-current={s === step ? 'step' : undefined} className={cn('h-1.5 w-10 rounded-full', i + 1 <= stepIndex ? 'bg-neon-cyan shadow-[0_0_8px_#00e5ff]' : 'bg-white/10')}>
                <span className="sr-only">Step {i + 1}: {s === 'character' ? 'Choose character' : 'Name your developer'}</span>
              </li>
            ))}
          </ol>
        )}
      </header>

      <AnimatePresence mode="wait">
        {step === 'intro' && (
          <motion.section
            key="intro"
            exit={{ opacity: 0, scale: 0.98 }}
            className="grid-bg relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 pb-16 text-center"
          >
            <motion.div initial={{ opacity: 0, scale: 0.6, rotate: -30 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}>
              <LogoMark className="h-24 w-24 drop-shadow-[0_0_30px_rgba(0,229,255,0.6)]" />
            </motion.div>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="eyebrow mt-8">
              Signal acquired · New developer detected
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 16, letterSpacing: '0.5em' }}
              animate={{ opacity: 1, y: 0, letterSpacing: '0.12em' }}
              transition={{ delay: 0.6, duration: 0.9 }}
              className="mt-3 bg-gradient-to-r from-neon-cyan via-[#9fdcff] to-neon-purple bg-clip-text font-display text-5xl font-bold text-transparent sm:text-7xl"
            >
              DEVQUEST
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1 }} className="mt-4 font-display text-xl text-ink sm:text-2xl">
              Enter the Code. Master the Quest.
            </motion.p>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 }} className="mt-4 max-w-xl text-dim">
              Six worlds stand between you and full-stack mastery. Write real code, defeat bosses, defend the network and ship to production, with an AI copilot at your side.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.7 }} className="mt-10">
              <Button size="lg" onClick={() => setStep('character')} icon={<Sparkles size={18} />}>
                Begin your quest
              </Button>
            </motion.div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.9 }} className="flex w-full flex-col items-center">
              <AccountChoices />
            </motion.div>
          </motion.section>
        )}

        {step === 'character' && (
          <motion.section
            key="character"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30 }}
            className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 pb-40 sm:px-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:pb-10"
          >
            <div>
              <p className="eyebrow">Step 1 of 2</p>
              <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Choose your developer</h1>
              <p className="mt-2 max-w-2xl text-dim">Characters are cosmetic: every one of them can learn everything. You can change yours any time in Settings.</p>
              <CharacterGrid value={characterId} onChange={setCharacterId} className="mt-6" />
            </div>

            <aside aria-live="polite" className="panel-raised hud-cut flex flex-col gap-4 self-start p-5 lg:sticky lg:top-6">
              <AnimatePresence mode="wait">
                <motion.div key={character.id + previewTier} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  <CharacterAvatar character={character} tier={previewTier} className="mx-auto aspect-[5/6] w-full max-w-[300px] rounded-xl" />
                </motion.div>
              </AnimatePresence>
              <CharacterDossier character={character} compact />
              <fieldset>
                <legend className="mb-2 font-mono text-[11px] uppercase tracking-[0.18em] text-faint">Preview rank evolution</legend>
                <div className="flex flex-wrap gap-1.5">
                  {RANKS.map((r) => (
                    <button
                      key={r.tier}
                      onClick={() => setPreviewTier(r.tier)}
                      aria-pressed={previewTier === r.tier}
                      className={cn('rounded-lg border px-2 py-1 text-[11px]', previewTier === r.tier ? 'border-neon-cyan/60 bg-neon-cyan/10 text-neon-cyan' : 'border-line text-dim hover:text-ink')}
                    >
                      Lv {r.minLevel}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-dim">{RANKS[previewTier].title}</p>
              </fieldset>
            </aside>

            <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-void/90 p-4 pb-[calc(16px+env(safe-area-inset-bottom))] backdrop-blur-xl lg:static lg:col-span-2 lg:border-0 lg:bg-transparent lg:p-0">
              {/* Phones: the large dossier sits below the grid, so summarise the selection here. */}
              <p aria-hidden className="mb-3 truncate text-sm lg:hidden">
                <span className="font-display font-semibold" style={{ color: character.accent }}>{character.name}</span>
                <span className="text-dim"> · {character.personality}</span>
              </p>
              <div className="flex justify-between gap-3">
              <Button variant="ghost" onClick={() => setStep('intro')} icon={<ArrowLeft size={16} />}>Back</Button>
              <Button onClick={() => setStep('name')}>
                Play as {character.name} <ArrowRight size={16} />
              </Button>
              </div>
            </div>
          </motion.section>
        )}

        {step === 'name' && (
          <motion.section
            key="name"
            initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
            className="mx-auto flex w-full max-w-4xl flex-1 items-center px-4 pb-10 sm:px-8"
          >
            <form onSubmit={finish} noValidate className="grid w-full items-center gap-8 md:grid-cols-[280px_1fr]">
              <div className="relative mx-auto w-56 md:w-full">
                <div className="absolute -inset-6 -z-10 rounded-full blur-3xl" style={{ background: character.accent, opacity: 0.18 }} />
                <CharacterAvatar character={character} className="aspect-[5/6] w-full animate-float rounded-2xl" />
              </div>
              <div>
                <p className="eyebrow">Step 2 of 2</p>
                <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Name your developer</h1>
                <p className="mt-2 text-dim">This is the name other learners will see on your profile.</p>

                <label htmlFor="nickname" className="mt-6 block text-sm font-medium text-ink">Player nickname</label>
                <input
                  id="nickname"
                  autoFocus
                  autoComplete="nickname"
                  maxLength={NICKNAME_MAX + 5}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  onBlur={() => setTouched(true)}
                  aria-invalid={touched && !nick.ok}
                  aria-describedby="nickname-help"
                  placeholder="e.g. ByteRunner"
                  className={cn(
                    'mt-2 h-13 w-full rounded-xl border bg-void/60 px-4 font-display text-lg text-ink placeholder:text-faint focus:outline-none',
                    touched && !nick.ok ? 'border-neon-red/70' : 'border-line-strong focus:border-neon-cyan/70',
                  )}
                />
                <p id="nickname-help" className={cn('mt-2 text-sm', touched && !nick.ok ? 'text-[#ff8a9a]' : 'text-faint')}>
                  {touched && !nick.ok ? nick.error : `3 to ${NICKNAME_MAX} characters: letters, numbers, spaces, - or _.`}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <Chip tone="cyan">{character.name}</Chip>
                  <Chip>Lv 1 · Beginner Developer</Chip>
                  <Chip tone="green">Foundation Forest</Chip>
                </div>

                {submitError && <p role="alert" className="mt-4 rounded-lg border border-neon-red/40 bg-neon-red/10 px-3 py-2 text-sm text-[#ff8a9a]">{submitError}</p>}

                <div className="mt-8 flex justify-between gap-3">
                  <Button variant="ghost" onClick={() => setStep('character')} icon={<ArrowLeft size={16} />}>Back</Button>
                  <Button type="submit" size="lg" disabled={submitting}>
                    {submitting ? <Loader2 size={18} className="animate-spin" /> : null}
                    Enter the Command Center
                  </Button>
                </div>
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  )
}
