import { ArrowLeft, ArrowRight, Check, CheckCircle2, Lock, Map as MapIcon, Sparkles, Trophy } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef, useState } from 'react'
import type { Files } from '@/curriculum/content'
import { useParams } from 'react-router-dom'
import type { Step } from '@/curriculum/content'
import { getMissionContent } from '@/curriculum/missionContent'
import { allMissions, WORLDS } from '@/curriculum/worlds'
import { Button, ButtonLink } from '@/design/components/Button'
import { Chip } from '@/design/components/Chip'
import { Panel } from '@/design/components/Panel'
import { CodeWorkspace } from '@/features/missions/CodeWorkspace'
import { HintsPanel } from '@/features/missions/HintsPanel'
import { CodeBlock, Markdown } from '@/features/missions/Markdown'
import { KIND_META } from '@/features/missions/MissionCard'
import { QuizStep } from '@/features/missions/QuizStep'
import { usePlayer } from '@/features/player/PlayerContext'
import { RewardSummary } from '@/features/rewards/RewardSummary'
import { useRewards } from '@/features/rewards/RewardsContext'
import { locateMission, type Reward } from '@/game/engine'
import { bossAvailable, isWorldUnlocked, missionState, unlockingWorld } from '@/game/progress'
import { cn } from '@/lib/cn'
import { NotFoundPage } from './NotFoundPage'

const STEP_LABEL: Record<Step['kind'], string> = { concept: 'Learn', quiz: 'Quiz', code: 'Build' }

export function MissionPage() {
  const { missionId = '' } = useParams()
  const loc = locateMission(missionId)
  const content = getMissionContent(missionId)
  if (!loc || !content) return <NotFoundPage />
  // Remount per mission so step state never leaks between missions.
  return <MissionPlayer key={missionId} missionId={missionId} />
}

function MissionPlayer({ missionId }: { missionId: string }) {
  const { world, chapter, mission } = locateMission(missionId)!
  const { steps } = getMissionContent(missionId)!
  const { progress, recordEvent } = usePlayer()
  const { announce } = useRewards()
  const [index, setIndex] = useState(0)
  const [done, setDone] = useState<boolean[]>(() => steps.map((s) => s.kind === 'concept'))
  const [hintsUsed, setHintsUsed] = useState(0)
  /** The code that last passed every check, sent with the completion for the server's audit trail. */
  const passedFiles = useRef<Files | null>(null)
  const [solutionViewed, setSolutionViewed] = useState(false)
  const [copilotUsed, setCopilotUsed] = useState(false)
  const [score, setScore] = useState<number | undefined>(undefined)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [rewards, setRewards] = useState<Reward[] | null>(null)

  const unlocked = isWorldUnlocked(WORLDS, world.id, progress)
  const state = missionState(world, mission.id, progress)
  const meta = KIND_META[mission.kind]
  const list = allMissions(world)
  const position = list.findIndex((m) => m.id === mission.id)

  if (!rewards && (!unlocked || state === 'locked')) {
    const prev = list[position - 1]
    return (
      <Panel className="mx-auto max-w-xl p-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-line-strong bg-void/50 text-dim"><Lock size={24} /></span>
        <h1 className="mt-4 text-2xl font-bold">{mission.title} is locked</h1>
        <p className="mt-2 text-dim">{!unlocked ? `${world.name} opens once you defeat ${unlockingWorld(WORLDS, world)?.boss.name ?? "the previous world's boss"}.` : `Clear “${prev?.title}” first. Missions open in order so each one builds on the last.`}</p>
        <ButtonLink to={`/map/${world.id}`} className="mt-6" icon={<MapIcon size={16} />}>Back to {world.name}</ButtonLink>
      </Panel>
    )
  }

  const step = steps[index]
  const reachable = (i: number) => i === 0 || done.slice(0, i).every(Boolean)
  const isLast = index === steps.length - 1
  const markDone = (i: number, value: boolean) => setDone((d) => d.map((x, k) => (k === i ? value : x)))
  const allDone = done.every(Boolean)

  async function complete() {
    setSaving(true)
    setError(null)
    try {
      const r = await recordEvent({ type: 'mission-complete', missionId: mission.id, hintsUsed, solutionViewed, copilotUsed, score }, { files: passedFiles.current ?? undefined })
      setRewards(r)
      announce(r)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save your progress.')
    } finally {
      setSaving(false)
    }
  }

  if (rewards) {
    const next = list[position + 1]
    const bossReady = !next && bossAvailable(world, progress)
    const record = progress.missions[mission.id]
    return (
      <div className="mx-auto max-w-3xl">
        <Panel className="relative overflow-hidden p-6 sm:p-8">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgb(163_255_102/0.18),transparent_60%)]" aria-hidden />
          <div className="relative text-center">
            <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }}
              className="mx-auto grid h-20 w-20 place-items-center rounded-full border-2 border-neon-green bg-neon-green/10 text-neon-green shadow-[0_0_40px_-6px_#a3ff66]">
              <Trophy size={36} />
            </motion.span>
            <p className="eyebrow mt-5">Mission cleared</p>
            <h1 className="title-hero mt-1 text-3xl sm:text-4xl">{mission.title}</h1>
            <p className="mt-2 text-sm text-dim">
              {record?.assisted ? 'Cleared with help. That is how learning works. Try a replay without hints when you feel ready.' : 'Cleared independently. Nicely done.'}
            </p>
          </div>
          <div className="relative mt-6"><RewardSummary rewards={rewards} /></div>
          <div className="relative mt-7 flex flex-wrap justify-center gap-3">
            {next ? (
              <ButtonLink to={`/missions/${next.id}`} icon={<ArrowRight size={16} />}>Next: {next.title}</ButtonLink>
            ) : bossReady ? (
              <ButtonLink to={`/map/${world.id}/boss`} icon={<Sparkles size={16} />}>Face {world.boss.name}</ButtonLink>
            ) : null}
            <ButtonLink to={`/map/${world.id}`} variant="secondary" icon={<MapIcon size={16} />}>{world.name}</ButtonLink>
          </div>
        </Panel>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ButtonLink to={`/map/${world.id}`} variant="ghost" size="sm" icon={<ArrowLeft size={16} />}>{world.name}</ButtonLink>
        <div className="flex flex-wrap gap-2">
          <Chip tone="purple" icon={<meta.icon size={12} />}>{meta.label}</Chip>
          <Chip>{mission.difficulty}</Chip>
          <Chip tone="cyan">{mission.xp} XP</Chip>
          {state === 'completed' && <Chip tone="green" icon={<Check size={12} />}>Cleared · practice run</Chip>}
        </div>
      </div>

      <header>
        <p className="font-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: world.accent }}>Chapter {world.chapters.indexOf(chapter) + 1} · {chapter.title}</p>
        <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">{mission.title}</h1>
        <p className="mt-2 max-w-3xl border-l-2 border-neon-purple pl-3 text-[15px] italic text-ink/85">“{mission.story}”</p>
      </header>

      <nav aria-label="Mission steps">
        <ol className="flex gap-2 overflow-x-auto pb-1">
          {steps.map((s, i) => {
            const can = reachable(i)
            return (
              <li key={i} className="shrink-0">
                <button
                  onClick={() => can && setIndex(i)}
                  disabled={!can}
                  aria-current={i === index ? 'step' : undefined}
                  className={cn(
                    'flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                    i === index ? 'border-neon-purple bg-neon-purple/20 text-ink' : done[i] ? 'border-neon-green/40 text-neon-green' : 'border-line text-dim hover:text-ink',
                  )}
                >
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-void/60 font-mono text-[10px]">{done[i] && i !== index ? <Check size={11} /> : i + 1}</span>
                  <span className="font-medium">{STEP_LABEL[s.kind]}</span>
                  <span className="hidden max-w-[160px] truncate sm:inline">· {s.title}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      <motion.div key={index} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        {step.kind === 'concept' && (
          <Panel className="max-w-3xl p-5 sm:p-7">
            <h2 className="font-display text-2xl font-semibold">{step.title}</h2>
            <Markdown source={step.body} className="mt-4" />
            {step.example && <div className="mt-5"><CodeBlock language={step.example.language} code={step.example.code} /></div>}
          </Panel>
        )}
        {step.kind === 'quiz' && (
          <Panel className="max-w-3xl p-5 sm:p-7">
            <QuizStep title={step.title} questions={step.questions} passRatio={step.passRatio} onResult={(r) => {
              markDone(index, r.passed)
              if (mission.kind === 'quiz') setScore((s) => s ?? r.score)
            }} />
          </Panel>
        )}
        {step.kind === 'code' && (
          <CodeWorkspace
            draftKey={`mission:${mission.id}:${index}`}
            starter={step.starter}
            checks={step.checks}
            onEvaluated={(ev, files) => { if (ev.allPassed) { markDone(index, true); passedFiles.current = files } }}
            copilot={{ kind: 'mission', id: `${mission.id}:${index}`, title: `${mission.title}: ${step.title}`, instructions: step.instructions, onUsed: () => setCopilotUsed(true) }}
            brief={
              <section className="rounded-xl border border-line bg-void/30 p-4">
                <h2 className="font-display text-xl font-semibold">{step.title}</h2>
                <Markdown source={step.instructions} className="mt-2 text-sm" />
                {done[index] && (
                  <div className="mt-4 rounded-lg border border-neon-green/40 bg-neon-green/10 p-3 text-sm">
                    <p className="flex items-center gap-2 font-semibold text-neon-green"><CheckCircle2 size={16} /> All checks passed</p>
                    <p className="mt-1 text-ink/90">{step.explanation}</p>
                  </div>
                )}
              </section>
            }
            help={
              <HintsPanel
                hints={step.hints}
                used={hintsUsed}
                onReveal={() => setHintsUsed((h) => Math.min(h + 1, step.hints.length))}
                solution={step.solution}
                solutionViewed={solutionViewed}
                onViewSolution={() => setSolutionViewed(true)}
              />
            }
          />
        )}
      </motion.div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <Button variant="ghost" icon={<ArrowLeft size={16} />} disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>Back</Button>
        <div className="flex flex-wrap items-center gap-3">
          {error && <p role="alert" className="text-sm text-[#ff8a9a]">{error}</p>}
          {!done[index] && <span className="text-xs text-dim">{step.kind === 'quiz' ? 'Pass the quiz to continue.' : 'Pass every objective to continue.'}</span>}
          {isLast ? (
            <Button onClick={complete} disabled={!allDone || saving} icon={<Trophy size={16} />}>{saving ? 'Saving…' : 'Complete mission'}</Button>
          ) : (
            <Button onClick={() => setIndex((i) => i + 1)} disabled={!done[index]} icon={<ArrowRight size={16} />}>Continue</Button>
          )}
        </div>
      </div>
    </div>
  )
}
