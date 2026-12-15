import { ArrowLeft, Construction } from 'lucide-react'
import { ButtonLink } from '@/design/components/Button'
import { Chip } from '@/design/components/Chip'
import { Panel } from '@/design/components/Panel'
import type { NavItem } from '@/app/nav'

/** Honest state for a screen whose phase has not shipped yet. Never fakes content. */
export function InDevelopmentPage({ item }: { item: NavItem }) {
  const Icon = item.icon
  return (
    <Panel raised className="hud-cut grid-bg mx-auto mt-6 max-w-2xl p-8 text-center sm:p-12">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-neon-cyan/30 bg-neon-cyan/10 text-neon-cyan shadow-glow-cyan">
        <Icon size={30} />
      </div>
      <h1 className="mt-6 text-3xl font-bold">{item.label}</h1>
      <p className="mx-auto mt-3 max-w-md text-dim">{item.description}</p>
      <div className="mt-5 flex justify-center">
        <Chip tone="orange" icon={<Construction size={12} />}>Arrives in build phase {item.phase}</Chip>
      </div>
      <ButtonLink to="/" variant="secondary" className="mt-8" icon={<ArrowLeft size={16} />}>
        Back to the Command Center
      </ButtonLink>
    </Panel>
  )
}
