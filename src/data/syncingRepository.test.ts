import { beforeEach, describe, expect, it } from 'vitest'
import { LocalRepository } from './localRepository'
import { MemoryStorage } from './memoryStorage'
import { OfflineError, RepositoryError, RetryLaterError, SignInRequiredError, type Repository } from './repository'
import { offlineKey, SyncingRepository } from './syncingRepository'

/** A stand-in for the account API: the device save, behind a network switch. */
function fakeServer() {
  const backing = new LocalRepository(new MemoryStorage())
  const net = { online: true, busy: false, signedIn: true, calls: [] as string[] }
  const handler: ProxyHandler<LocalRepository> = {
    get(target, prop, receiver) {
      const v = Reflect.get(target, prop, receiver)
      if (prop === 'ensureSession') {
        return async () => {
          if (!net.online) throw new OfflineError('offline')
          if (!net.signedIn) throw new SignInRequiredError('refreshing')
        }
      }
      if (typeof v !== 'function') return v
      return async (...args: unknown[]) => {
        if (!net.online) throw new OfflineError('offline')
        if (net.busy && prop === 'recordEvent') throw new RetryLaterError('busy')
        net.calls.push(String(prop))
        return v.apply(target, args)
      }
    },
  }
  const api = new Proxy(backing, handler) as unknown as Repository & { importGuestProgress(): Promise<{ imported: number; skipped: number }>; ensureSession(): Promise<void> }
  return { api, backing, net }
}

const done = (missionId: string) => ({ type: 'mission-complete' as const, missionId, hintsUsed: 0, solutionViewed: false })

describe('SyncingRepository', () => {
  let server: ReturnType<typeof fakeServer>
  let storage: MemoryStorage
  let repo: SyncingRepository

  beforeEach(async () => {
    server = fakeServer()
    storage = new MemoryStorage()
    repo = new SyncingRepository(server.api, 'user-1', storage)
    await repo.createProfile({ nickname: 'Valid', characterId: 'nova' })
    // a first online visit stores the snapshot
    await Promise.all([repo.getProfile(), repo.getProgress(), repo.getRecords(), repo.listActivity(), repo.listNotifications(), repo.getSettings()])
  })

  it('passes straight through while online', async () => {
    const rewards = await repo.recordEvent(done('forest-roots-1'))
    expect(rewards).toContainEqual(expect.objectContaining({ kind: 'xp', amount: 50 }))
    expect((await server.backing.getProfile())!.xp).toBe(50)
    expect(repo.getStatus().pending).toBe(0)
  })

  it('serves the stored copy offline and queues results with local rewards', async () => {
    server.net.online = false
    expect((await repo.getProfile())!.nickname).toBe('Valid')
    const rewards = await repo.recordEvent(done('forest-roots-1'))
    expect(rewards).toContainEqual(expect.objectContaining({ kind: 'xp', amount: 50 }))
    // the next mission unlocks locally, so the learner can carry on
    await repo.recordEvent(done('forest-roots-2'))
    expect((await repo.getProgress()).missions['forest-roots-2']).toBeDefined()
    expect((await repo.getProfile())!.xp).toBeGreaterThanOrEqual(100)
    expect(repo.getStatus()).toMatchObject({ pending: 2, pendingResults: 2, offline: true })
    // nothing reached the server yet
    expect((await server.backing.getProfile())!.xp).toBe(0)
    // the queue survives a reload of the app
    expect(JSON.parse(storage.getItem(offlineKey('user-1'))!).queue).toHaveLength(2)
  })

  it('refuses locked missions offline with the same rules as the server', async () => {
    server.net.online = false
    await expect(repo.recordEvent(done('forest-roots-2'))).rejects.toThrow(RepositoryError)
    expect(repo.getStatus().pending).toBe(0)
  })

  it('replays the queue in order on reconnect, and the server decides the rewards', async () => {
    server.net.online = false
    await repo.recordEvent(done('forest-roots-1'))
    await repo.recordEvent(done('forest-roots-2'))
    let synced = 0
    repo.onSynced(() => { synced++ })
    server.net.online = true
    const profile = await repo.getProfile()
    expect(server.net.calls.filter((c) => c === 'recordEvent')).toHaveLength(2)
    expect(repo.getStatus()).toMatchObject({ pending: 0, offline: false, dropped: [] })
    expect(profile!.xp).toBe((await server.backing.getProfile())!.xp)
    expect(synced).toBe(1)
  })

  it('keeps the queue when the server says retry later', async () => {
    server.net.online = false
    await repo.recordEvent(done('forest-roots-1'))
    server.net.online = true
    server.net.busy = true
    await repo.flush()
    expect(repo.getStatus().pending).toBe(1)
    server.net.busy = false
    await repo.flush()
    expect(repo.getStatus().pending).toBe(0)
    expect((await server.backing.getProfile())!.xp).toBe(50)
  })

  it('never drops queued work while the sign-in is being refreshed', async () => {
    server.net.online = false
    await repo.recordEvent(done('forest-roots-1'))
    server.net.online = true
    server.net.signedIn = false
    // reads fall back to the device copy instead of reading an empty account with the public key
    expect((await repo.getProfile())!.xp).toBe(50)
    expect(repo.getStatus()).toMatchObject({ pending: 1, dropped: [] })
    // a new result also waits
    await repo.recordEvent(done('forest-roots-2'))
    expect(repo.getStatus().pendingResults).toBe(2)
    server.net.signedIn = true
    await repo.flush()
    expect(repo.getStatus()).toMatchObject({ pending: 0, dropped: [] })
    expect((await server.backing.getProgress()).missions['forest-roots-2']).toBeDefined()
  })

  it('drops what the server refuses and reports it', async () => {
    server.net.online = false
    await repo.recordEvent(done('forest-roots-1'))
    // meanwhile another device cleared the same mission; a repeat is only practice, so make the server refuse instead
    await server.backing.resetAll()
    server.net.online = true
    await repo.flush()
    expect(repo.getStatus().pending).toBe(0)
    expect(repo.getStatus().dropped).toHaveLength(1)
    repo.dismissDropped()
    expect(repo.getStatus().dropped).toHaveLength(0)
  })

  it('queues drafts and settings offline, keeping only the latest of each', async () => {
    server.net.online = false
    await repo.saveDraft('m:1', { html: 'a', css: '', js: '' })
    await repo.saveDraft('m:1', { html: 'b', css: '', js: '' })
    await repo.updateSettings({ reduceMotion: true })
    await repo.updateSettings({ ambientEffects: false })
    expect(await repo.getDraft('m:1')).toEqual({ html: 'b', css: '', js: '' })
    expect(repo.getStatus().pending).toBe(2)
    server.net.online = true
    await repo.flush()
    expect(await server.backing.getDraft('m:1')).toEqual({ html: 'b', css: '', js: '' })
    expect(await server.backing.getSettings()).toMatchObject({ reduceMotion: true, ambientEffects: false })
  })

  it('edits a stored project offline and syncs it', async () => {
    const p = await repo.createProject({ name: 'Site', template: 'blank', files: { html: '<p>hi</p>', css: '', js: '' } } as never)
    await repo.getProject(p.id)
    server.net.online = false
    const edited = await repo.updateProject(p.id, { name: 'Renamed' })
    expect(edited.name).toBe('Renamed')
    await expect(repo.createProject({ name: 'New', template: 'blank', files: { html: '', css: '', js: '' } } as never)).rejects.toThrow(OfflineError)
    server.net.online = true
    await repo.flush()
    expect((await server.backing.getProject(p.id))!.name).toBe('Renamed')
  })

  it('needs one online visit before offline play', async () => {
    const fresh = new SyncingRepository(server.api, 'user-2', new MemoryStorage())
    server.net.online = false
    await expect(fresh.getProfile()).rejects.toThrow(OfflineError)
    await expect(fresh.recordEvent(done('forest-roots-1'))).rejects.toThrow(OfflineError)
  })

  it('forgets the stored copy on sign-out but keeps unsynced work', async () => {
    server.net.online = false
    await repo.recordEvent(done('forest-roots-1'))
    SyncingRepository.forgetSnapshot(storage, 'user-1')
    const stored = JSON.parse(storage.getItem(offlineKey('user-1'))!)
    expect(stored.snapshot).toEqual({})
    expect(stored.queue).toHaveLength(1)
    await repo.flush()
    SyncingRepository.forgetSnapshot(new MemoryStorage(), 'nobody')
  })
})
