import { useSyncExternalStore } from 'react'
import { SyncingRepository, type SyncStatus } from '@/data/syncingRepository'
import { useRepository } from '@/features/player/PlayerContext'

const IDLE: SyncStatus = { pending: 0, pendingResults: 0, syncing: false, offline: false, dropped: [] }
const noop = () => () => {}

/** Offline queue status of the account save; a still store for guests (their save is already on the device). */
export function useSyncStatus(): { status: SyncStatus; repo: SyncingRepository | null } {
  const repository = useRepository()
  const repo = repository instanceof SyncingRepository ? repository : null
  const status = useSyncExternalStore(repo ? repo.subscribe : noop, repo ? repo.getStatus : () => IDLE)
  return { status, repo }
}

