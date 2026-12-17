import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Files } from '@/curriculum/content'
import type { Repository } from '@/data/repository'
import { SyncingRepository } from '@/data/syncingRepository'
import type { ActivityEvent, NewProfileInput, PlayerNotification, PlayerProgress, PlayerProfile, PlayerRecords, PlayerSettings, ProfilePatch } from '@/data/types'
import type { GameEvent, Reward } from '@/game/engine'
import { dailyFor, dayKey } from '@/game/dailyQuests'

type Status = 'loading' | 'ready' | 'error'

interface PlayerState {
  status: Status
  error: string | null
  profile: PlayerProfile | null
  notifications: PlayerNotification[]
  settings: PlayerSettings
  progress: PlayerProgress
  activity: ActivityEvent[]
  records: PlayerRecords
  /** Reports a verified learning event; resolves with the rewards the engine granted. */
  recordEvent(event: GameEvent, options?: { files?: Files }): Promise<Reward[]>
  createProfile(input: NewProfileInput): Promise<void>
  updateProfile(patch: ProfilePatch): Promise<void>
  updateSettings(patch: Partial<PlayerSettings>): Promise<void>
  markAllNotificationsRead(): Promise<void>
  resetAll(): Promise<void>
  reload(): Promise<void>
}

const PlayerCtx = createContext<PlayerState | null>(null)
const RepoCtx = createContext<Repository | null>(null)

/** Direct repository access for non-game data such as drafts. */
export function useRepository(): Repository {
  const repo = useContext(RepoCtx)
  if (!repo) throw new Error('useRepository must be used inside <PlayerProvider>')
  return repo
}

export function PlayerProvider({ repository, children }: { repository: Repository; children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading')
  const [error, setError] = useState<string | null>(null)
  const [profile, setProfile] = useState<PlayerProfile | null>(null)
  const [notifications, setNotifications] = useState<PlayerNotification[]>([])
  const [settings, setSettings] = useState<PlayerSettings>({ reduceMotion: false, ambientEffects: true })
  const [progress, setProgress] = useState<PlayerProgress>({ missions: {}, bossesDefeated: {} })
  const [activity, setActivity] = useState<ActivityEvent[]>([])
  const [records, setRecords] = useState<PlayerRecords>(() => ({ achievements: {}, skills: {}, daily: dailyFor(null, dayKey(new Date())), ledger: [] }))

  const reload = useCallback(async (background = false) => {
    try {
      const [p, n, s, pr, a, r] = await Promise.all([
        repository.getProfile(), repository.listNotifications(), repository.getSettings(), repository.getProgress(), repository.listActivity(), repository.getRecords(),
      ])
      setRecords(r)
      setProfile(p)
      setProgress(pr)
      setActivity(a)
      setNotifications(n)
      setSettings(s)
      setError(null)
      setStatus('ready')
    } catch (e) {
      // a background refresh that fails (e.g. offline) keeps what is on screen
      if (background) return
      setError(e instanceof Error ? e.message : 'Could not load your save data.')
      setStatus('error')
    }
  }, [repository])

  useEffect(() => {
    void reload()
  }, [reload])

  // Cross-device sync (account saves): pick up changes made on another device when the app comes back into view or
  // back online, and the server's verdict after queued offline results were sent.
  useEffect(() => {
    if (!(repository instanceof SyncingRepository)) return
    const refresh = () => { void reload(true) }
    const onVisible = () => { if (document.visibilityState === 'visible') refresh() }
    const off = repository.onSynced(refresh)
    // while offline results wait, keep trying (the browser's online event is not always reliable)
    const timer = window.setInterval(() => {
      if (repository.getStatus().pending && navigator.onLine !== false) void repository.flush()
    }, 30_000)
    window.addEventListener('online', refresh)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      off()
      window.clearInterval(timer)
      window.removeEventListener('online', refresh)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [repository, reload])

  const value = useMemo<PlayerState>(
    () => ({
      status, error, profile, notifications, settings, progress, activity, records, reload,
      async recordEvent(event, options) {
        const rewards = await repository.recordEvent(event, options)
        const [p, pr, a, n, r] = await Promise.all([
          repository.getProfile(), repository.getProgress(), repository.listActivity(), repository.listNotifications(), repository.getRecords(),
        ])
        setProfile(p)
        setProgress(pr)
        setActivity(a)
        setNotifications(n)
        setRecords(r)
        return rewards
      },
      async createProfile(input) {
        setProfile(await repository.createProfile(input))
        setNotifications(await repository.listNotifications())
        setActivity(await repository.listActivity())
      },
      async updateProfile(patch) {
        setProfile(await repository.updateProfile(patch))
        setActivity(await repository.listActivity())
      },
      async updateSettings(patch) {
        setSettings(await repository.updateSettings(patch))
      },
      async markAllNotificationsRead() {
        await repository.markAllNotificationsRead()
        setNotifications(await repository.listNotifications())
      },
      async resetAll() {
        await repository.resetAll()
        await reload()
      },
    }),
    [status, error, profile, notifications, settings, progress, activity, records, reload, repository],
  )

  return <RepoCtx.Provider value={repository}><PlayerCtx.Provider value={value}>{children}</PlayerCtx.Provider></RepoCtx.Provider>
}

export function usePlayer(): PlayerState {
  const ctx = useContext(PlayerCtx)
  if (!ctx) throw new Error('usePlayer must be used inside <PlayerProvider>')
  return ctx
}

/** For screens rendered behind the profile guard, where a profile always exists. */
export function useProfile(): PlayerProfile {
  const { profile } = usePlayer()
  if (!profile) throw new Error('useProfile used before onboarding finished')
  return profile
}
