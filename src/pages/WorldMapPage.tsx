import { useState } from 'react'
import { WORLDS } from '@/curriculum/worlds'
import type { WorldId } from '@/curriculum/types'
import { getCharacter } from '@/features/characters/characters'
import { usePlayer, useProfile } from '@/features/player/PlayerContext'
import { WorldMap } from '@/features/worlds/WorldMap'
import { WorldSummary } from '@/features/worlds/WorldSummary'
import { levelForXp, rankForLevel } from '@/game/levels'
import { currentWorld, isWorldUnlocked } from '@/game/progress'

export function WorldMapPage() {
  const profile = useProfile()
  const { progress, settings } = usePlayer()
  const [selected, setSelected] = useState<WorldId>(() => currentWorld(WORLDS, progress).id)
  const world = WORLDS.find((w) => w.id === selected) ?? WORLDS[0]
  const unlockedCount = WORLDS.filter((w) => isWorldUnlocked(WORLDS, w.id, progress)).length

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Navigation</p>
          <h1 className="title-hero mt-1 text-4xl">World Map</h1>
        </div>
        <p className="font-mono text-xs text-dim">{unlockedCount} / {WORLDS.length} worlds unlocked</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-label="Map" className="panel h-[62dvh] overflow-hidden lg:h-[calc(100dvh-200px)] lg:min-h-[560px]">
          <WorldMap
            worlds={WORLDS}
            progress={progress}
            character={getCharacter(profile.characterId)}
            tier={rankForLevel(levelForXp(profile.xp)).tier}
            selected={selected}
            onSelect={setSelected}
            reduceMotion={settings.reduceMotion}
          />
        </section>
        <aside aria-live="polite" aria-label={`${world.name} details`} className="panel p-4 lg:max-h-[calc(100dvh-200px)] lg:overflow-y-auto">
          <WorldSummary world={world} />
        </aside>
      </div>
    </div>
  )
}
