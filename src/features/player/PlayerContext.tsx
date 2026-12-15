import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Repository } from '@/data/repository'
import type { ActivityEvent, NewProfileInput, PlayerNotification, PlayerProgress, PlayerProfile, PlayerSettings, ProfilePatch } from '@/data/types'

type Status = 'loading' | 'ready' | 'error'

interface PlayerState {
  status: Status
  error: string | null
  profile: PlayerProfile | null
  notifications: PlayerNotification[]
  settings: PlayerSettings
  progress: PlayerProgress
  activity: ActivityEvent[]
  createProfile(input: NewProfileInput): Promise<void>
  updateProfile(patch: ProfilePatch): Promise<void>
  updateSettings(patch: Partial<PlayerSettings>): Promise<void>
  markAllNotificationsRead(): Promise<void>
  resetAll(): Promise<void>
  reload(): Promise<void>
}

const PlayerCtx = createContext<PlayerState | null>(null)

export function PlayerProvider({ repository, children }: { repository: Repository; children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading')
  const [error, setError] = useState<string | null>(null)
  const [profile, setProfile] = useState<PlayerProfile | null>(null)
  const [notifications, setNotifications] = useState<PlayerNotification[]>([])
  const [settings, setSettings] = useState<PlayerSettings>({ reduceMotion: false, ambientEffects: true })
  const [progress, setProgress] = useState<PlayerProgress>({ missions: {}, bossesDefeated: {} })
  const [activity, setActivity] = useState<ActivityEvent[]>([])

  const reload = useCallback(async () => {
    try {
      const [p, n, s, pr, a] = await Promise.all([
        repository.getProfile(), repository.listNotifications(), repository.getSettings(), repository.getProgress(), repository.listActivity(),
      ])
      setProfile(p)
      setProgress(pr)
      setActivity(a)
      setNotifications(n)
      setSettings(s)
      setError(null)
      setStatus('ready')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load your save data.')
      setStatus('error')
    }
  }, [repository])

  useEffect(() => {
    void reload()
  }, [reload])

  const value = useMemo<PlayerState>(
    () => ({
      status, error, profile, notifications, settings, progress, activity, reload,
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
    [status, error, profile, notifications, settings, progress, activity, reload, repository],
  )

  return <PlayerCtx.Provider value={value}>{children}</PlayerCtx.Provider>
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
