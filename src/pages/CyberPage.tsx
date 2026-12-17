import { ArrowRight, Bot, Check, Lock, ShieldAlert, ShieldCheck, Skull } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CYBER_CASES, SEVERITY_ORDER, type CyberCase, type Severity } from '@/curriculum/cyber/cases'
import { WORLD_BY_ID, WORLDS } from '@/curriculum/worlds'
import { Button, ButtonLink } from '@/design/components/Button'
import { Chip } from '@/design/components/Chip'
import { Panel } from '@/design/components/Panel'
import { ProgressRing } from '@/design/components/ProgressRing'
import { CopilotPanel } from '@/features/copilot/CopilotPanel'
import { usePlayer } from '@/features/player/PlayerContext'
import { WorldScene } from '@/features/worlds/WorldScene'
import { openThreats, securityScore, threatLevel } from '@/game/cyber'
import { bossAvailable, isWorldUnlocked, missionState, nextStep, unlockingWorld, type MissionState } from '@/game/progress'
import { cn } from '@/lib/cn'

const SEVERITY_TONE: Record<Severity, 'red' | 'orange' | 'purple' | 'cyan'> = { critical: 'red', high: 'orange', medium: 'purple', low: 'cyan' }
const SEVERITY_BAR: Record<Severity, string> = { critical: 'bg-neon-red', high: 'bg-neon-orange', medium: 'bg-neon-purple', low: 'bg-neon-cyan' }

type Filter = 'all' | 'open' | 'resolved'

/**
 * Cyber Defense Center: the security operations view of World 05. Every incident is a Cyber Defense HQ mission,
 * so status, score and threat level come only from verified progress.
 */
export function CyberPage() {
  const { progress } = usePlayer()
  const world = WORLD_BY_ID.cyber
  const unlocked = isWorldUnlocked(WORLDS, world.id, progress)
  const gate = unlockingWorld(WORLDS, world)
  const missions = new Map(world.chapters.flatMap((c) => c.missions).map((m) => [m.id, m]))
  const state = (id: string): MissionState => (unlocked ? missionState(world, id, progress) : 'locked')

  const score = securityScore(CYBER_CASES, progress)
  const open = openThreats(CYBER_CASES, progress)
  const level = threatLevel(open)
  const resolved = CYBER_CASES.filter((c) => progress.missions[c.missionId]).length
  const step = nextStep(world, progress)
  const bossDefeated = Boolean(progress.bossesDefeated[world.id])
  const bossReady = unlocked && bossAvailable(world, progress) && !bossDefeated

  const [filter, setFilter] = useState<Filter>('all')
  const shown = CYBER_CASES.filter((c) => filter === 'all' || (filter === 'resolved') === Boolean(progress.missions[c.missionId]))

  const compared = CYBER_CASES.filter((c): c is CyberCase & { comparison: NonNullable<CyberCase['comparison']> } => Boolean(c.comparison))
  const [topicId, setTopicId] = useState(compared[0].missionId)
  const topic = compared.find((c) => c.missionId === topicId) ?? compared[0]
  const declassified = Boolean(progress.missions[topic.missionId])
  const [copilotOpen, setCopilotOpen] = useState(false)

  return (
    <div className="space-y-5">
      {/* ── hero ── */}
      <Panel className="grid overflow-hidden md:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          <div>
            <p className="eyebrow" style={{ color: world.accent }}>World 05 · {world.name}</p>
            <h1 className="title-hero mt-1 text-4xl sm:text-5xl">Cyber Defense Center</h1>
            <p className="mt-2 max-w-xl text-dim">{world.tagline} Investigate incidents in isolated, deliberately vulnerable training apps, patch them, and prove the fix with automated attacks.</p>
          </div>
          {!unlocked ? (
            <p className="flex items-start gap-2 rounded-xl border border-line bg-white/5 p-3 text-sm text-dim">
              <Lock size={16} className="mt-0.5 shrink-0" />
              <span>The operations floor opens when you defeat <b className="text-ink">{gate?.boss.name}</b> in {gate?.name}. These labs build on HTML, CSS and JavaScript.</span>
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              {bossReady ? <ButtonLink to={`/map/${world.id}/boss`} icon={<Skull size={16} />}>Final investigation</ButtonLink>
                : step?.mission ? <ButtonLink to={`/missions/${step.mission.id}`} icon={<ArrowRight size={16} />}>{resolved ? 'Next incident' : 'Start your first shift'}</ButtonLink>
                : <ButtonLink to={`/map/${world.id}`} variant="secondary">View the world</ButtonLink>}
              {step?.mission && !bossReady && <span className="text-sm text-dim">{step.mission.title} · {step.chapter.title}</span>}
            </div>
          )}
          <p className="text-xs text-dim">Rules of engagement: every lab here runs offline in a sandbox and is built to be attacked. Only ever test real systems you own or have written permission to test.</p>
        </div>
        <WorldScene world={world.id} locked={!unlocked} className="min-h-[220px] md:min-h-full" title="Security operations center" />
      </Panel>

      {/* ── status ── */}
      <div className="grid gap-4 md:grid-cols-[auto_minmax(0,1fr)]">
        <Panel className="flex items-center gap-5 p-5">
          <ProgressRing value={score / 100} size={112} label={`Security score ${score} out of 100`}>
            <span className="font-display text-3xl font-bold">{score}</span>
          </ProgressRing>
          <div>
            <p className="panel-title">Security score</p>
            <p className="mt-1 text-sm text-dim">{resolved} of {CYBER_CASES.length} incidents resolved</p>
            <p className="text-sm text-dim">Final investigation: {bossDefeated ? <span className="text-neon-green">secured</span> : bossReady ? 'ready' : 'locked'}</p>
          </div>
        </Panel>
        <Panel className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="panel-title">Threat level</p>
            {level === 'clear'
              ? <Chip tone="green" icon={<ShieldCheck size={13} />}>All clear</Chip>
              : <Chip tone={SEVERITY_TONE[level]} icon={<ShieldAlert size={13} />}>{level}</Chip>}
          </div>
          <ul className="mt-4 grid gap-2.5" aria-label="Open incidents by severity">
            {SEVERITY_ORDER.map((s) => {
              const total = CYBER_CASES.filter((c) => c.severity === s).length
              return (
                <li key={s} className="grid grid-cols-[5rem_minmax(0,1fr)_auto] items-center gap-3 text-sm">
                  <span className="capitalize text-dim">{s}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                    <span className={cn('block h-full rounded-full', SEVERITY_BAR[s])} style={{ width: `${total ? (open[s] / total) * 100 : 0}%` }} />
                  </span>
                  <span className="whitespace-nowrap text-right font-mono text-xs text-dim">{open[s]} / {total} open</span>
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>

      {/* ── incident board ── */}
      <Panel className="p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Incident board</p>
            <h2 className="text-lg font-semibold">Case files</h2>
          </div>
          <div role="group" aria-label="Filter incidents" className="flex flex-wrap gap-2">
            {(['all', 'open', 'resolved'] as const).map((f) => (
              <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f}
                className={cn('rounded-full border px-3 py-1.5 text-sm capitalize transition-colors', filter === f ? 'border-neon-purple bg-neon-purple/20 text-ink' : 'border-line text-dim hover:text-ink')}>
                {f}
              </button>
            ))}
          </div>
        </div>
        {shown.length ? (
          <ul className="mt-4 divide-y divide-line">
            {shown.map((c) => {
              const m = missions.get(c.missionId)
              if (!m) return null
              const st = state(c.missionId)
              const body = (
                <>
                  <span className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                    <span className="flex shrink-0 items-center gap-2 sm:w-24 sm:flex-col sm:items-start sm:gap-1">
                      <span className="font-mono text-xs text-dim">{c.caseId}</span>
                      <Chip tone={SEVERITY_TONE[c.severity]} className="w-fit">{c.severity}</Chip>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-ink">{m.title}</span>
                      <span className="block text-sm text-dim">{c.alert}</span>
                      <span className="block font-mono text-[11px] text-dim">{c.category}</span>
                    </span>
                  </span>
                  <span className={cn('flex shrink-0 items-center gap-1 text-xs font-medium', st === 'completed' ? 'text-neon-green' : st === 'available' ? 'text-[#d9c6ff]' : 'text-dim')}>
                    {st === 'completed' ? <><Check size={13} /> Resolved</> : st === 'available' ? <>Investigate <ArrowRight size={13} /></> : <><Lock size={12} /> Locked</>}
                  </span>
                </>
              )
              return (
                <li key={c.caseId}>
                  {st === 'locked' ? (
                    <div className="flex items-center gap-3 py-3 opacity-75" aria-label={`${c.caseId} ${m.title}, ${c.severity}, locked`}>{body}</div>
                  ) : (
                    <Link to={`/missions/${c.missionId}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-white/5">{body}</Link>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-dim">{filter === 'resolved' ? 'No incidents resolved yet. Your first shift starts with the Threat Board.' : 'Every incident is resolved. The board is quiet.'}</p>
        )}
      </Panel>

      {/* ── final investigation ── */}
      <Panel className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-neon-red/15 text-[#ff8a9a]"><Skull size={26} /></span>
        <div className="min-w-0 flex-1">
          <p className="eyebrow">Final investigation</p>
          <p className="font-display text-xl font-semibold">{world.boss.name} <span className="text-sm font-normal text-dim">· {world.boss.title}</span></p>
          <p className="text-sm text-dim">{world.boss.challenge}</p>
        </div>
        {bossDefeated ? <Chip tone="green" icon={<Check size={13} />}>Secured</Chip>
          : bossReady ? <ButtonLink to={`/map/${world.id}/boss`} icon={<Skull size={16} />}>Investigate</ButtonLink>
          : <p className="flex items-center gap-1.5 text-xs text-dim sm:max-w-[12rem]"><Lock size={13} className="shrink-0" /> Resolve every incident to open it.</p>}
      </Panel>

      {/* ── vulnerable vs secure ── */}
      <Panel className="p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Secure coding reference</p>
            <h2 className="text-lg font-semibold">Vulnerable vs secure</h2>
            <p className="mt-1 max-w-2xl text-sm text-dim">Study the flaw now. Each secure version is declassified when you resolve its incident.</p>
          </div>
          <Button size="sm" variant="secondary" aria-expanded={copilotOpen} aria-controls="copilot-panel" onClick={() => setCopilotOpen((v) => !v)} icon={<Bot size={15} className="text-[#c3a2ff]" />}>Ask Copilot</Button>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <div role="group" aria-label="Choose a topic" className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {compared.map((c) => (
              <button key={c.missionId} type="button" onClick={() => setTopicId(c.missionId)} aria-pressed={c.missionId === topic.missionId}
                className={cn('flex shrink-0 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors',
                  c.missionId === topic.missionId ? 'border-neon-purple bg-neon-purple/15 text-ink' : 'border-line text-dim hover:text-ink')}>
                {c.comparison.topic}
                {progress.missions[c.missionId] ? <Check size={13} className="text-neon-green" aria-label="declassified" /> : <Lock size={12} aria-label="secure version locked" />}
              </button>
            ))}
          </div>
          <div className="min-w-0 space-y-3">
            <div className="grid gap-3 2xl:grid-cols-2">
              <CodeCard label="Vulnerable" tone="red" language={topic.comparison.language} code={topic.comparison.vulnerable} />
              {declassified ? (
                <CodeCard label="Secure" tone="green" language={topic.comparison.language} code={topic.comparison.secure} />
              ) : (
                <div className="grid place-items-center rounded-xl border border-dashed border-line p-5 text-center text-sm text-dim">
                  <div>
                    <Lock size={18} className="mx-auto mb-2" />
                    <p>Classified. Resolve <b className="text-ink">{topic.caseId} · {missions.get(topic.missionId)?.title}</b> to see the secure version.</p>
                  </div>
                </div>
              )}
            </div>
            <p className="text-sm text-dim"><b className="text-ink">Why it matters: </b>{declassified ? topic.comparison.why : firstSentence(topic.comparison.why)}</p>
          </div>
        </div>
      </Panel>

      <CopilotPanel
        open={copilotOpen} onClose={() => setCopilotOpen(false)} kind="arena"
        historyKey={`cyber:${topic.missionId}`} historyTitle={`Cyber Defense Center: ${topic.comparison.topic}`}
        getContext={() => ({
          kind: 'mission',
          id: `cyber-center:${topic.missionId}`,
          title: `Cyber Defense Center: ${topic.comparison.topic}`,
          instructions: declassified
            ? 'The learner is studying a vulnerable-versus-secure code comparison. Explain why the vulnerable snippet is exploitable and how the secure one fixes it.'
            : 'The learner is studying a vulnerable code snippet before solving the matching mission. Explain why it is exploitable and what kind of attack works against it, but do not write the fixed code.',
          files: { html: '', css: '', js: `// VULNERABLE\n${topic.comparison.vulnerable}${declassified ? `\n\n// SECURE\n${topic.comparison.secure}` : ''}\n` },
        })}
      />
    </div>
  )
}

/** Before a case is resolved, only the part of the explanation about the flaw is shown. */
function firstSentence(text: string) {
  return /^.*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text
}

function CodeCard({ label, tone, language, code }: { label: string; tone: 'red' | 'green'; language: string; code: string }) {
  return (
    <figure className={cn('min-w-0 overflow-hidden rounded-xl border', tone === 'red' ? 'border-neon-red/40' : 'border-neon-green/40')}>
      <figcaption className={cn('flex items-center justify-between px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider', tone === 'red' ? 'bg-neon-red/10 text-[#ff8a9a]' : 'bg-neon-green/10 text-neon-green')}>
        {label}<span className="text-dim">{language}</span>
      </figcaption>
      <pre tabIndex={0} className="overflow-x-auto bg-night p-3 font-mono text-[13px] leading-relaxed text-ink"><code>{code}</code></pre>
    </figure>
  )
}
