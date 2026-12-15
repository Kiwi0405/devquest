import { beforeEach, describe, expect, it } from 'vitest'
import { LocalRepository } from './localRepository'

describe('LocalRepository', () => {
  let repo: LocalRepository
  beforeEach(() => {
    localStorage.clear()
    repo = new LocalRepository(localStorage)
  })

  it('creates a profile with zero progress and a welcome notification', async () => {
    const p = await repo.createProfile({ nickname: ' Byte  Runner ', characterId: 'vega' })
    expect(p).toMatchObject({ nickname: 'Byte Runner', characterId: 'vega', xp: 0, coins: 0 })
    expect(await repo.getProfile()).toEqual(p)
    const notes = await repo.listNotifications()
    expect(notes).toHaveLength(1)
    expect(notes[0].read).toBe(false)
  })

  it('validates input and refuses a second profile', async () => {
    await expect(repo.createProfile({ nickname: 'x', characterId: 'nova' })).rejects.toThrow()
    await expect(repo.createProfile({ nickname: 'Valid', characterId: 'nobody' })).rejects.toThrow('Unknown character')
    await repo.createProfile({ nickname: 'Valid', characterId: 'nova' })
    await expect(repo.createProfile({ nickname: 'Again', characterId: 'nova' })).rejects.toThrow()
  })

  it('only patches cosmetic fields, never XP or coins', async () => {
    await repo.createProfile({ nickname: 'Valid', characterId: 'nova' })
    const sneaky = { characterId: 'kai', xp: 99999, coins: 500 } as unknown as { characterId: string }
    const p = await repo.updateProfile(sneaky)
    expect(p).toMatchObject({ characterId: 'kai', xp: 0, coins: 0 })
  })

  it('recovers from corrupt storage and resets cleanly', async () => {
    localStorage.setItem('devquest:v1', '{not json')
    expect(await repo.getProfile()).toBeNull()
    await repo.createProfile({ nickname: 'Valid', characterId: 'nova' })
    await repo.markAllNotificationsRead()
    expect((await repo.listNotifications()).every((n) => n.read)).toBe(true)
    await repo.resetAll()
    expect(await repo.getProfile()).toBeNull()
  })

  it('logs activity for meaningful changes and starts with empty progress', async () => {
    await repo.createProfile({ nickname: 'Valid', characterId: 'nova' })
    await repo.updateProfile({ characterId: 'kai' })
    await repo.updateProfile({ characterId: 'kai' }) // no-op: no new event
    await repo.updateProfile({ nickname: 'Renamed' })
    const acts = await repo.listActivity()
    expect(acts.map((a) => a.kind)).toEqual(['rename', 'character', 'joined'])
    expect(await repo.getProgress()).toEqual({ missions: {}, bossesDefeated: {} })
  })

  describe('recordEvent', () => {
    const done = (missionId: string) => ({ type: 'mission-complete' as const, missionId, hintsUsed: 0, solutionViewed: false })

    it('rejects missions that are locked or unknown', async () => {
      await repo.createProfile({ nickname: 'Valid', characterId: 'nova' })
      await expect(repo.recordEvent(done('forest-roots-2'))).rejects.toThrow('previous mission')
      await expect(repo.recordEvent(done('made-up'))).rejects.toThrow('Unknown mission')
      await expect(repo.recordEvent({ type: 'boss-defeated', worldId: 'forest', hintsUsed: 0 })).rejects.toThrow('Clear every mission')
      expect((await repo.getProfile())!.xp).toBe(0)
    })

    it('records progress, XP, activity and notifications through the engine', async () => {
      await repo.createProfile({ nickname: 'Valid', characterId: 'nova' })
      const rewards = await repo.recordEvent(done('forest-roots-1'))
      expect(rewards).toContainEqual(expect.objectContaining({ kind: 'xp', amount: 50 }))
      expect((await repo.getProfile())!.xp).toBe(50)
      expect((await repo.getProgress()).missions['forest-roots-1']).toBeDefined()
      const records = await repo.getRecords()
      expect(records.achievements['first-line']).toBeDefined()
      expect(records.ledger.length).toBeGreaterThan(0)
      expect(records.daily.quests).toHaveLength(3)
      const activity = await repo.listActivity()
      expect(activity.map((a) => a.kind)).toEqual(expect.arrayContaining(['mission', 'achievement']))
      // next mission is now open
      await expect(repo.recordEvent(done('forest-roots-2'))).resolves.toBeDefined()
    })
  })
})
