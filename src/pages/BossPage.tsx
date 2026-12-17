import { ArrowLeft, Crown, Lock, Map as MapIcon, Skull, Swords } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef, useState } from 'react'
import type { Files } from '@/curriculum/content'
import { useParams } from 'react-router-dom'
import { getBossContent } from '@/curriculum/missionContent'
import { getWorld, WORLDS } from '@/curriculum/worlds'
import { Button, ButtonLink } from '@/design/components/Button'
import { Panel } from '@/design/components/Panel'
import type { Evaluation } from '@/features/evaluator/checks'
import { CodeWorkspace } from '@/features/missions/CodeWorkspace'
import { HintsPanel } from '@/features/missions/HintsPanel'
import { Markdown } from '@/features/missions/Markdown'
import { usePlayer } from '@/features/player/PlayerContext'
import { RewardSummary } from '@/features/rewards/RewardSummary'
import { useRewards } from '@/features/rewards/RewardsContext'
import { WorldScene } from '@/features/worlds/WorldScene'
import type { Reward } from '@/game/engine'
import { bossAvailable, isWorldUnlocked } from '@/game/progress'
import { NotFoundPage } from './NotFoundPage'

/** Boss battle: one big practical build. Each passing check strikes the boss. Hints only, no solution. */
export function BossPage() {
  const { worldId } = useParams()
  const world = getWorld(worldId)
  const content = world ? getBossContent(world.id) : undefined
  const { progress, recordEvent } = usePlayer()
  const { announce } = useRewards()
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null)
  const [hintsUsed, setHintsUsed] = useState(0)
  /** The code that last passed every check, sent with the completion for the server's audit trail. */
  const passedFiles = useRef<Files | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [rewards, setRewards] = useState<Reward[] | null>(null)

  if (!world) return <NotFoundPage />
  const boss = world.boss

  if (!content) {
    return (
      <Panel className="mx-auto max-w-xl p-8 text-center">
        <h1 className="text-2xl font-bold">{boss.name} is still being forged</h1>
        <p className="mt-2 text-dim">This world's missions and boss battle are written world by world. They are not available yet.</p>
        <ButtonLink to={`/map/${world.id}`} className="mt-6" icon={<MapIcon size={16} />}>Back to {world.name}</ButtonLink>
      </Panel>
    )
  }

  const open = isWorldUnlocked(WORLDS, world.id, progress) && bossAvailable(world, progress)
  if (!open && !rewards) {
    return (
      <Panel className="mx-auto max-w-xl p-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-neon-red/50 bg-neon-red/10 text-[#ff8a9a]"><Lock size={24} /></span>
        <h1 className="mt-4 text-2xl font-bold">{boss.name} is sealed</h1>
        <p className="mt-2 text-dim">Clear every mission in {world.name} to break the seal. The boss tests everything those missions teach.</p>
        <ButtonLink to={`/map/${world.id}`} className="mt-6" icon={<MapIcon size={16} />}>Back to {world.name}</ButtonLink>
      </Panel>
    )
  }

  const defeatedBefore = Boolean(progress.bossesDefeated[world.id])
  const total = content.checks.length
  const passed = evaluation?.passed ?? 0
  const hp = 1 - passed / total
  const nextWorld = WORLDS[world.order]

  async function claim() {
    setSaving(true)
    setError(null)
    try {
      const r = await recordEvent({ type: 'boss-defeated', worldId: world!.id, hintsUsed }, { files: passedFiles.current ?? undefined })
      setRewards(r)
      announce(r)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the victory.')
    } finally {
      setSaving(false)
    }
  }

  if (rewards) {
    return (
      <div className="mx-auto max-w-3xl">
        <Panel className="relative overflow-hidden p-0">
          <WorldScene world={world.id} className="absolute inset-0 h-full w-full opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-b from-void/60 via-void/90 to-void" aria-hidden />
          <div className="relative p-6 text-center sm:p-10">
            <motion.span initial={{ scale: 0.5, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 12 }}
              className="mx-auto grid h-24 w-24 place-items-center rounded-full border-2 border-neon-orange bg-neon-orange/10 text-neon-orange shadow-[0_0_60px_-8px_#ffaa48]">
              <Crown size={44} />
            </motion.span>
            <p className="eyebrow mt-5">Victory</p>
            <h1 className="title-hero mt-1 text-4xl sm:text-5xl">{boss.name} falls</h1>
            <p className="mx-auto mt-3 max-w-md text-dim">You proved it in practice: {boss.challenge.charAt(0).toLowerCase() + boss.challenge.slice(1)}</p>
            <div className="mt-7 text-left"><RewardSummary rewards={rewards} /></div>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              {nextWorld && <ButtonLink to={`/map/${nextWorld.id}`} icon={<MapIcon size={16} />}>Travel to {nextWorld.name}</ButtonLink>}
              <ButtonLink to="/map" variant="secondary">World map</ButtonLink>
            </div>
          </div>
        </Panel>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <ButtonLink to={`/map/${world.id}`} variant="ghost" size="sm" icon={<ArrowLeft size={16} />}>{world.name}</ButtonLink>

      <Panel className="relative overflow-hidden border-neon-red/40 p-0">
        <WorldScene world={world.id} className="absolute inset-0 h-full w-full opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-r from-void via-void/85 to-void/30" aria-hidden />
        <div className="relative flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7">
          <motion.span
            animate={hp > 0 ? { scale: [1, 1.04, 1] } : { rotate: 90, opacity: 0.5 }}
            transition={{ duration: 2.4, repeat: hp > 0 ? Infinity : 0 }}
            className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl border-2 border-neon-red/70 bg-neon-red/10 text-[#ff8a9a] shadow-[0_0_30px_-4px_#ff4b64]"
          >
            <Skull size={38} />
          </motion.span>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#ff8a9a]">Boss battle · {boss.xp} XP{defeatedBefore ? ' · rematch' : ''}</p>
            <h1 className="title-hero text-3xl sm:text-4xl">{boss.name}</h1>
            <p className="text-sm text-dim">{boss.title}</p>
            <div className="mt-3">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider">
                <span className="text-[#ff8a9a]">Boss HP</span>
                <span className="text-ink">{total - passed} / {total}</span>
              </div>
              <div role="meter" aria-label={`${boss.name} health`} aria-valuemin={0} aria-valuemax={total} aria-valuenow={total - passed}
                className="mt-1 flex h-3 gap-0.5 overflow-hidden rounded-full bg-white/5 p-0.5">
                {content.checks.map((c, i) => {
                  const hit = evaluation?.results.find((r) => r.id === c.id)?.passed
                  return <span key={c.id} style={{ transitionDelay: `${i * 30}ms` }} className={`flex-1 rounded-sm bg-gradient-to-r from-neon-red to-neon-orange transition-opacity duration-500 ${hit ? 'opacity-10' : 'opacity-100'}`} />
                })}
              </div>
            </div>
          </div>
        </div>
      </Panel>

      <CodeWorkspace
        draftKey={`boss:${world.id}`}
        starter={content.starter}
        checks={content.checks}
        runLabel="Strike"
        runIcon={<Swords size={16} />}
        objectivesTitle="Weak points"
        onEvaluated={(ev, files) => { setEvaluation(ev); if (ev.allPassed) passedFiles.current = files }}
        copilot={{ kind: 'boss', id: `boss:${world.id}`, title: `${boss.name} (${world.name} boss)`, instructions: content.briefing }}
        brief={
          <section className="rounded-xl border border-line bg-void/30 p-4">
            <h2 className="font-display text-xl font-semibold">The challenge</h2>
            <Markdown source={content.briefing} className="mt-2 text-sm" />
            {evaluation?.allPassed && (
              <div className="mt-4 rounded-lg border border-neon-orange/50 bg-neon-orange/10 p-3">
                <p className="font-semibold text-neon-orange">{boss.name} is staggering. Finish it!</p>
                {error && <p role="alert" className="mt-1 text-sm text-[#ff8a9a]">{error}</p>}
                <Button className="mt-3" onClick={claim} disabled={saving} icon={<Crown size={16} />}>{saving ? 'Saving…' : `Defeat ${boss.name}`}</Button>
              </div>
            )}
          </section>
        }
        help={<HintsPanel hints={content.hints} used={hintsUsed} onReveal={() => setHintsUsed((h) => Math.min(h + 1, content.hints.length))} />}
      />
    </div>
  )
}
