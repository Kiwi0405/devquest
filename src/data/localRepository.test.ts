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

  describe('projects', () => {
    const files = { html: '<h1>Hi</h1>', css: 'h1 { color: red; }', js: 'console.log(1)' }

    it('creates, lists, updates, duplicates and deletes projects', async () => {
      const a = await repo.createProject({ name: '  My   Board ', template: 'dom', files })
      expect(a).toMatchObject({ name: 'My Board', template: 'dom', files })
      const b = await repo.createProject({ name: 'Second', template: 'console', files: { html: '', css: '' } })
      expect(b.files.js).toBe('')
      await new Promise((r) => setTimeout(r, 5))
      const updated = await repo.updateProject(a.id, { name: 'Renamed', files: { ...files, js: 'console.log(2)' } })
      expect(updated.name).toBe('Renamed')
      const list = await repo.listProjects()
      expect(list.map((p) => p.id)).toEqual([a.id, b.id]) // most recently updated first
      expect(list[0]).not.toHaveProperty('files')
      expect(list[0].size).toBe(files.html.length + files.css.length + 'console.log(2)'.length)
      const copy = await repo.duplicateProject(a.id)
      expect(copy).toMatchObject({ name: 'Renamed (copy)', files: updated.files })
      expect(copy.id).not.toBe(a.id)
      await repo.deleteProject(a.id)
      expect(await repo.getProject(a.id)).toBeNull()
      expect((await repo.listProjects()).length).toBe(2)
    })

    it('validates names, templates, sizes and ids', async () => {
      await expect(repo.createProject({ name: '   ', template: 'blank', files })).rejects.toThrow('name')
      await expect(repo.createProject({ name: 'x'.repeat(61), template: 'blank', files })).rejects.toThrow('60')
      await expect(repo.createProject({ name: 'Ok', template: 'nope' as never, files })).rejects.toThrow('template')
      await expect(repo.createProject({ name: 'Big', template: 'blank', files: { html: 'x'.repeat(200_001), css: '' } })).rejects.toThrow('characters')
      await expect(repo.createProject({ name: 'Bad', template: 'blank', files: { html: 1, css: '' } as never })).rejects.toThrow('not valid')
      await expect(repo.updateProject('missing', { name: 'x' })).rejects.toThrow('no longer exists')
      await expect(repo.deleteProject('missing')).rejects.toThrow('no longer exists')
    })

    it('caps the number of projects', async () => {
      for (let i = 0; i < 50; i++) await repo.createProject({ name: `P${i}`, template: 'blank', files })
      await expect(repo.createProject({ name: 'One more', template: 'blank', files })).rejects.toThrow('up to 50')
    })

    it('survives corrupted storage and is cleared by resetAll', async () => {
      localStorage.setItem('devquest:projects:v1', '{broken')
      expect(await repo.listProjects()).toEqual([])
      localStorage.setItem('devquest:projects:v1', JSON.stringify([{ id: 1 }, null]))
      expect(await repo.listProjects()).toEqual([])
      await repo.createProject({ name: 'Keep', template: 'blank', files })
      await repo.resetAll()
      expect(await repo.listProjects()).toEqual([])
    })
  })

  describe('Copilot conversations', () => {
    it('saves, restores and clears a conversation per context', async () => {
      await repo.appendConversation('mission:forest-roots-1', [{ role: 'user', content: 'Hint?' }, { role: 'assistant', content: 'Try alt.' }], 'Roots')
      await repo.appendConversation('mission:forest-roots-1', [{ role: 'user', content: 'More?' }, { role: 'assistant', content: 'Check src.' }], 'Roots')
      expect((await repo.getConversation('mission:forest-roots-1')).map((t) => t.content)).toEqual(['Hint?', 'Try alt.', 'More?', 'Check src.'])
      expect(await repo.getConversation('arena:scratch')).toEqual([])
      await repo.clearConversation('mission:forest-roots-1')
      expect(await repo.getConversation('mission:forest-roots-1')).toEqual([])
    })

    it('rejects an invalid key and keeps only the latest turns', async () => {
      await expect(repo.appendConversation('bad key!', [{ role: 'user', content: 'x' }], 't')).rejects.toThrow()
      const many = Array.from({ length: 120 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `t${i}` }) as const)
      await repo.appendConversation('arena:scratch', many, 'Arena')
      const kept = await repo.getConversation('arena:scratch')
      expect(kept).toHaveLength(100)
      expect(kept.at(-1)?.content).toBe('t119')
    })
  })

  it('exports the guest save for import into an account', async () => {
    await repo.createProfile({ nickname: 'Guest', characterId: 'nova' })
    await repo.recordEvent({ type: 'mission-complete', missionId: 'forest-roots-1', hintsUsed: 1, solutionViewed: false, score: 1 })
    const save = repo.exportForImport()
    expect(save.profile?.nickname).toBe('Guest')
    expect(save.missions).toEqual([{ missionId: 'forest-roots-1', hintsUsed: 1, solutionViewed: false, copilotUsed: false, score: 1 }])
    expect(save.bosses).toEqual([])
  })
})

