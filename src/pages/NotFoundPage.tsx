import { ButtonLink } from '@/design/components/Button'
import { Panel } from '@/design/components/Panel'

export function NotFoundPage() {
  return (
    <Panel raised className="mx-auto mt-10 max-w-lg p-10 text-center">
      <p className="font-mono text-5xl font-bold text-neon-red drop-shadow-[0_0_14px_#ff4b64]">404</p>
      <h1 className="mt-4 text-2xl font-bold">This sector does not exist</h1>
      <p className="mt-2 text-dim">The route you followed leads off the map.</p>
      <ButtonLink to="/" className="mt-6">Return to base</ButtonLink>
    </Panel>
  )
}
