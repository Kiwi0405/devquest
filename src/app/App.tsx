import { Loader2 } from 'lucide-react'
import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { createBrowserRouter, createHashRouter, Navigate, Outlet, RouterProvider, useLocation, useNavigate } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import { NAV_ITEMS } from '@/app/nav'
import { AppShell } from '@/app/layout/AppShell'
import { Button } from '@/design/components/Button'
import { Logo } from '@/design/components/Logo'
import { useAccount } from '@/features/account/AccountContext'
import { LogoMark } from '@/design/components/Logo'
import { Starfield } from '@/design/components/Starfield'
import { RouteError } from '@/features/errors/ErrorScreens'
import { OnboardingPage } from '@/features/onboarding/OnboardingPage'
import { usePlayer } from '@/features/player/PlayerContext'
import { DashboardPage } from '@/pages/DashboardPage'
import { InDevelopmentPage } from '@/pages/InDevelopmentPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

function Gate({ need, children }: { need: 'profile' | 'no-profile' | 'any'; children: ReactNode }) {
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

/** /account works with or without a character: inside the app shell once there is one, full-screen before that. */
function AccountLayout() {
  const { status, profile } = usePlayer()
  if (status !== 'ready') return <Gate need="any"><Outlet /></Gate>
  if (profile) return <AppShell />
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="px-5 py-4 sm:px-8"><Logo /></header>
      <main id="main" className="flex-1 px-4 pb-16 sm:px-8"><Outlet /></main>
    </div>
  )
}

/** Opening a password-reset link signs the learner in for one purpose: choosing a new password. */
function Root() {
  const { recovering } = useAccount()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  useEffect(() => {
    if (recovering && pathname !== '/account') navigate('/account', { replace: true })
  }, [recovering, pathname, navigate])
  return <Outlet />
}

// Route-level code splitting: heavier screens load on first visit.
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })))
const WorldMapPage = lazy(() => import('@/pages/WorldMapPage').then((m) => ({ default: m.WorldMapPage })))
const WorldDetailPage = lazy(() => import('@/pages/WorldDetailPage').then((m) => ({ default: m.WorldDetailPage })))
// Dev-only art gallery; the import is dropped from production builds.
const GalleryPage = import.meta.env.DEV ? lazy(() => import('@/dev/GalleryPage').then((m) => ({ default: m.GalleryPage }))) : () => null
const MissionsPage = lazy(() => import('@/pages/MissionsPage').then((m) => ({ default: m.MissionsPage })))
const MissionPage = lazy(() => import('@/pages/MissionPage').then((m) => ({ default: m.MissionPage })))
const BossPage = lazy(() => import('@/pages/BossPage').then((m) => ({ default: m.BossPage })))
const AchievementsPage = lazy(() => import('@/pages/AchievementsPage').then((m) => ({ default: m.AchievementsPage })))
const SkillTreePage = lazy(() => import('@/pages/SkillTreePage').then((m) => ({ default: m.SkillTreePage })))
const VerifyPage = import.meta.env.DEV ? lazy(() => import('@/dev/VerifyPage').then((m) => ({ default: m.VerifyPage }))) : () => null
const ArenaPage = lazy(() => import('@/pages/ArenaPage').then((m) => ({ default: m.ArenaPage })))
const ProjectsPage = lazy(() => import('@/pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage })))
const CyberPage = lazy(() => import('@/pages/CyberPage').then((m) => ({ default: m.CyberPage })))
const AccountPage = lazy(() => import('@/pages/AccountPage').then((m) => ({ default: m.AccountPage })))
const ProfilePage = lazy(() => import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })))

function PageLoader() {
  return (
    <div role="status" className="grid min-h-[40vh] place-items-center text-sm text-dim">
      <span className="flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Loading…</span>
    </div>
  )
}
const page = (el: ReactNode) => <Suspense fallback={<PageLoader />}>{el}</Suspense>

const builtRoutes = new Set(['/', '/account', '/settings', '/map', '/profile', '/missions', '/achievements', '/skills', '/arena', '/projects', '/cyber'])

// Hash routing for hosts that only serve a single file (the shareable preview build).
const createRouter = import.meta.env.VITE_HASH_ROUTER === '1' ? createHashRouter : createBrowserRouter

const router = createRouter([{ element: <Root />, errorElement: <div className="min-h-dvh p-4"><RouteError /></div>, children: [
  ...(import.meta.env.DEV ? [{ path: '/__gallery', element: page(<GalleryPage />) }, { path: '/__verify', element: page(<VerifyPage />) }] : []),
  { path: '/onboarding', element: <Gate need="no-profile"><OnboardingPage /></Gate> },
  { path: '/account', element: <AccountLayout />, children: [{ index: true, element: page(<AccountPage />) }] },
  {
    path: '/',
    element: <Gate need="profile"><AppShell /></Gate>,
    // errors in a screen render inside the shell, so navigation keeps working
    children: [{ errorElement: <RouteError />, children: [
      { index: true, element: <DashboardPage /> },
      { path: 'settings', element: page(<SettingsPage />) },
      { path: 'map', element: page(<WorldMapPage />) },
      { path: 'map/:worldId', element: page(<WorldDetailPage />) },
      { path: 'map/:worldId/boss', element: page(<BossPage />) },
      { path: 'missions', element: page(<MissionsPage />) },
      { path: 'missions/:missionId', element: page(<MissionPage />) },
      { path: 'achievements', element: page(<AchievementsPage />) },
      { path: 'skills', element: page(<SkillTreePage />) },
      { path: 'profile', element: page(<ProfilePage />) },
      { path: 'arena', element: page(<ArenaPage />) },
      { path: 'arena/:projectId', element: page(<ArenaPage />) },
      { path: 'projects', element: page(<ProjectsPage />) },
      { path: 'cyber', element: page(<CyberPage />) },
      ...NAV_ITEMS.filter((n) => !builtRoutes.has(n.to)).map((n) => ({ path: n.to.slice(1), element: <InDevelopmentPage item={n} /> })),
      { path: '*', element: <NotFoundPage /> },
    ] }],
  },
] }])

export function App() {
  const { settings } = usePlayer()
  return (
    <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>
      {settings.ambientEffects && <Starfield animate={!settings.reduceMotion} />}
      <RouterProvider router={router} />
    </MotionConfig>
  )
}
