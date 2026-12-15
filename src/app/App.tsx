import { Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import { NAV_ITEMS } from '@/app/nav'
import { AppShell } from '@/app/layout/AppShell'
import { Button } from '@/design/components/Button'
import { LogoMark } from '@/design/components/Logo'
import { Starfield } from '@/design/components/Starfield'
import { OnboardingPage } from '@/features/onboarding/OnboardingPage'
import { usePlayer } from '@/features/player/PlayerContext'
import { DashboardPage } from '@/pages/DashboardPage'
import { InDevelopmentPage } from '@/pages/InDevelopmentPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { SettingsPage } from '@/pages/SettingsPage'

function Gate({ need, children }: { need: 'profile' | 'no-profile'; children: ReactNode }) {
  const { status, profile, error, reload } = usePlayer()
  if (status === 'loading') {
    return (
      <div className="grid min-h-dvh place-items-center" role="status">
        <div className="flex flex-col items-center gap-4 text-dim">
          <LogoMark className="h-14 w-14 animate-pulse" />
          <span className="flex items-center gap-2 text-sm"><Loader2 size={16} className="animate-spin" /> Loading your save…</span>
        </div>
      </div>
    )
  }
  if (status === 'error') {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center" role="alert">
        <div>
          <h1 className="text-2xl font-bold">Could not load your save</h1>
          <p className="mt-2 text-dim">{error}</p>
          <Button className="mt-6" onClick={() => void reload()}>Try again</Button>
        </div>
      </div>
    )
  }
  if (need === 'profile' && !profile) return <Navigate to="/onboarding" replace />
  if (need === 'no-profile' && profile) return <Navigate to="/" replace />
  return <>{children}</>
}

const builtRoutes = new Set(['/', '/settings'])

const router = createBrowserRouter([
  { path: '/onboarding', element: <Gate need="no-profile"><OnboardingPage /></Gate> },
  {
    path: '/',
    element: <Gate need="profile"><AppShell /></Gate>,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'settings', element: <SettingsPage /> },
      ...NAV_ITEMS.filter((n) => !builtRoutes.has(n.to)).map((n) => ({ path: n.to.slice(1), element: <InDevelopmentPage item={n} /> })),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

export function App() {
  const { settings } = usePlayer()
  return (
    <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>
      {settings.ambientEffects && <Starfield animate={!settings.reduceMotion} />}
      <RouterProvider router={router} />
    </MotionConfig>
  )
}
