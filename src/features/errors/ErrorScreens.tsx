import { AlertTriangle, Home, RotateCw } from 'lucide-react'
import { Component, useEffect, type ErrorInfo, type ReactNode } from 'react'
import { useNavigate, useRouteError } from 'react-router-dom'
import { Button } from '@/design/components/Button'
import { describeError, isChunkLoadError, reloadOnceForNewVersion } from './errors'

function ErrorPanel({ error, onHome }: { error: unknown; onHome?(): void }) {
  const chunk = isChunkLoadError(error)
  return (
    <div role="alert" className="mx-auto mt-10 max-w-lg rounded-2xl border border-neon-red/40 bg-surface/80 p-8 text-center">
      <AlertTriangle className="mx-auto text-neon-red" size={32} aria-hidden />
      <h1 className="mt-4 text-2xl font-bold">{chunk ? 'New version available' : 'This screen hit a glitch'}</h1>
      <p className="mt-2 text-dim">{describeError(error)}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button icon={<RotateCw size={16} />} onClick={() => window.location.reload()}>Reload</Button>
        {onHome && <Button variant="secondary" icon={<Home size={16} />} onClick={onHome}>Dashboard</Button>}
      </div>
      {import.meta.env.DEV && error instanceof Error && <pre className="mt-6 overflow-auto text-left font-mono text-xs text-faint">{error.stack}</pre>}
    </div>
  )
}

/** Route-level error screen: the shell (navigation, HUD) stays usable around it. */
export function RouteError() {
  const error = useRouteError()
  const navigate = useNavigate()
  useEffect(() => {
    if (isChunkLoadError(error) && navigator.onLine !== false) reloadOnceForNewVersion()
    console.error(error)
  }, [error])
  return <ErrorPanel error={error} onHome={() => navigate('/')} />
}

/** Last line of defence outside the router (account start-up, providers). */
export class RootErrorBoundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state = { error: null as unknown }
  static getDerivedStateFromError(error: unknown) { return { error } }
  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(error, info.componentStack)
  }
  render() {
    if (this.state.error === null) return this.props.children
    return <div className="min-h-dvh p-4"><ErrorPanel error={this.state.error} onHome={() => { window.location.href = import.meta.env.BASE_URL }} /></div>
  }
}
