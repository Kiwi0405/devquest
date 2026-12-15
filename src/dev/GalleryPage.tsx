import { CHARACTERS } from '@/features/characters/characters'
import { CharacterAvatar } from '@/features/characters/CharacterAvatar'
import { WorldScene } from '@/features/worlds/WorldScene'
import { WORLDS } from '@/curriculum/worlds'

/** Dev-only art gallery (/__gallery). Not routed in production builds. */
export function GalleryPage() {
  return (
    <div className="space-y-8 p-6">
      <section>
        <h2 className="panel-title mb-3">World scenes</h2>
        <div className="grid grid-cols-3 gap-3">
          {WORLDS.map((w) => <figure key={w.id}><WorldScene world={w.id} className="aspect-video w-full rounded-xl" /><figcaption className="text-xs text-dim">{w.name}</figcaption></figure>)}
          <WorldScene world="city" locked className="aspect-video w-full rounded-xl" />
        </div>
      </section>
      <section>
        <h2 className="panel-title mb-3">Portraits · tier = index % 5</h2>
        <div className="grid grid-cols-5 gap-3">
          {CHARACTERS.map((c, i) => (
            <figure key={c.id}>
              <CharacterAvatar character={c} tier={i % 5} className="w-full rounded-xl" />
              <figcaption className="mt-1 text-xs text-dim">{c.name} · t{i % 5}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section>
        <h2 className="panel-title mb-3">Ring + head variants</h2>
        <div className="flex flex-wrap items-center gap-4">
          {CHARACTERS.map((c) => <CharacterAvatar key={c.id} character={c} variant="ring" className="h-28 w-28" />)}
          {CHARACTERS.map((c) => <CharacterAvatar key={c.id + 'h'} character={c} variant="head" className="h-10 w-10 rounded-lg" />)}
        </div>
      </section>
    </div>
  )
}
