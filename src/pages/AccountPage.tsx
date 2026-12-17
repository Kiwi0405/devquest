import { Cloud, Eye, EyeOff, HardDrive, KeyRound, Loader2, LogIn, LogOut, MailCheck, ShieldCheck, UserPlus } from 'lucide-react'
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, ButtonLink } from '@/design/components/Button'
import { Panel, SectionTitle } from '@/design/components/Panel'
import { AccountError, PASSWORD_MIN, useAccount } from '@/features/account/AccountContext'
import { usePlayer } from '@/features/player/PlayerContext'
import { cn } from '@/lib/cn'

type Mode = 'sign-in' | 'sign-up' | 'forgot'
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Sign in, create an account, reset a password, or manage the signed-in account. */
export function AccountPage() {
  const account = useAccount()
  const { profile } = usePlayer()

  return (
    <div className="mx-auto w-full max-w-xl space-y-6">
      <header>
        <p className="eyebrow">Account</p>
        <h1 className="mt-1 text-3xl font-bold">
          {account.recovering ? 'Choose a new password' : account.status === 'member' ? 'Your DevQuest account' : 'Save your progress'}
        </h1>
      </header>
      {!account.configured ? (
        <Panel className="p-6">
          <p className="flex items-center gap-2 font-semibold"><HardDrive size={18} className="text-neon-cyan" /> Accounts aren't available in this copy</p>
          <p className="mt-2 text-sm text-dim">
            This build of DevQuest isn't connected to its server, so everything is saved on this device. The full app (with its
            Supabase settings) lets you create an account and continue on any device.
          </p>
          {profile && <ButtonLink to="/" variant="secondary" className="mt-5">Back to the dashboard</ButtonLink>}
        </Panel>
      ) : account.recovering ? (
        <NewPasswordForm />
      ) : account.status === 'member' ? (
        <MemberPanel />
      ) : (
        <GuestPanel />
      )}
    </div>
  )
}

function GuestPanel() {
  const { profile } = usePlayer()
  const [mode, setMode] = useState<Mode>(profile ? 'sign-up' : 'sign-in')
  return (
    <>
      <Panel className="p-5 text-sm text-dim">
        <p className="flex items-center gap-2 font-semibold text-ink"><HardDrive size={16} className="text-neon-orange" /> You're playing as a guest</p>
        <p className="mt-1.5">
          {profile
            ? 'Your progress is saved only in this browser. Create a free account to keep it safe and continue on any device; you can bring this save with you.'
            : 'Sign in to continue your quest from another device, or create an account to start one.'}
        </p>
      </Panel>
      <Panel raised className="p-5 sm:p-6">
        {mode !== 'forgot' && (
          <div role="tablist" aria-label="Account" className="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-line bg-void/50 p-1">
            {(['sign-in', 'sign-up'] as const).map((m) => (
              <button key={m} role="tab" type="button" aria-selected={mode === m} onClick={() => setMode(m)}
                className={cn('h-10 rounded-lg text-sm font-semibold transition-colors', mode === m ? 'bg-neon-purple/25 text-ink' : 'text-dim hover:text-ink')}>
                {m === 'sign-in' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>
        )}
        {mode === 'sign-in' && <SignInForm onForgot={() => setMode('forgot')} />}
        {mode === 'sign-up' && <SignUpForm />}
        {mode === 'forgot' && <ForgotForm onBack={() => setMode('sign-in')} />}
      </Panel>
    </>
  )
}

function SignInForm({ onForgot }: { onForgot(): void }) {
  const { signIn } = useAccount()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [state, setState] = useState<{ busy: boolean; error: string | null }>({ busy: false, error: null })

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!EMAIL.test(email.trim()) || !password) { setState({ busy: false, error: 'Enter your email and password.' }); return }
    setState({ busy: true, error: null })
    try {
      await signIn(email, password)
      navigate('/', { replace: true })
    } catch (err) {
      setState({ busy: false, error: err instanceof AccountError ? err.message : 'Sign-in failed. Try again.' })
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4" aria-label="Sign in">
      <Field label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} />
      <PasswordField label="Password" autoComplete="current-password" value={password} onChange={setPassword} />
      {state.error && <p role="alert" className="text-sm text-[#ff8a9a]">{state.error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onForgot} className="text-sm text-neon-cyan hover:underline">Forgot your password?</button>
        <Button type="submit" disabled={state.busy} icon={state.busy ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}>
          {state.busy ? 'Signing in…' : 'Sign in'}
        </Button>
      </div>
    </form>
  )
}

function SignUpForm() {
  const { signUp } = useAccount()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [touched, setTouched] = useState(false)
  const [state, setState] = useState<{ busy: boolean; error: string | null; sentTo: string | null }>({ busy: false, error: null, sentTo: null })

  const emailError = !EMAIL.test(email.trim()) ? 'Enter a valid email address.' : null
  const passwordError = password.length < PASSWORD_MIN ? `Use at least ${PASSWORD_MIN} characters.` : null
  const confirmError = confirm !== password ? 'The passwords don\'t match.' : null

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (emailError || passwordError || confirmError) return
    setState({ busy: true, error: null, sentTo: null })
    try {
      const result = await signUp(email, password)
      if (result === 'confirm') setState({ busy: false, error: null, sentTo: email.trim() })
      else navigate('/', { replace: true })
    } catch (err) {
      setState({ busy: false, error: err instanceof AccountError ? err.message : 'Sign-up failed. Try again.', sentTo: null })
    }
  }

  if (state.sentTo) {
    return (
      <div role="status" className="text-sm">
        <p className="flex items-center gap-2 font-semibold text-ink"><MailCheck size={18} className="text-neon-green" /> Check your inbox</p>
        <p className="mt-2 text-dim">
          We sent a confirmation link to <b className="text-ink">{state.sentTo}</b>. Open it on this device to finish creating
          your account. If nothing arrives in a few minutes, check spam, or sign in in case you already have an account.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4" aria-label="Create account">
      <Field label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} error={touched ? emailError : null} />
      <PasswordField label="Password" autoComplete="new-password" value={password} onChange={setPassword} error={touched ? passwordError : null} hint={`At least ${PASSWORD_MIN} characters.`} />
      <PasswordField label="Repeat password" autoComplete="new-password" value={confirm} onChange={setConfirm} error={touched ? confirmError : null} />
      {state.error && <p role="alert" className="text-sm text-[#ff8a9a]">{state.error}</p>}
      <Button type="submit" className="w-full" disabled={state.busy} icon={state.busy ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}>
        {state.busy ? 'Creating your account…' : 'Create account'}
      </Button>
      <p className="text-xs text-dim">Your password is handled by Supabase Auth and never stored by DevQuest itself.</p>
    </form>
  )
}

function ForgotForm({ onBack }: { onBack(): void }) {
  const { sendPasswordReset } = useAccount()
  const [email, setEmail] = useState('')
  const [state, setState] = useState<{ busy: boolean; error: string | null; sent: boolean }>({ busy: false, error: null, sent: false })

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!EMAIL.test(email.trim())) { setState({ busy: false, error: 'Enter a valid email address.', sent: false }); return }
    setState({ busy: true, error: null, sent: false })
    try {
      await sendPasswordReset(email)
      setState({ busy: false, error: null, sent: true })
    } catch (err) {
      setState({ busy: false, error: err instanceof AccountError ? err.message : 'That didn\'t work. Try again.', sent: false })
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4" aria-label="Reset password">
      <SectionTitle eyebrow="Forgot password" title="Get a reset link" />
      {state.sent ? (
        <p role="status" className="text-sm text-dim">If an account exists for <b className="text-ink">{email.trim()}</b>, a reset link is on its way. Open it on this device.</p>
      ) : (
        <>
          <Field label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} />
          {state.error && <p role="alert" className="text-sm text-[#ff8a9a]">{state.error}</p>}
        </>
      )}
      <div className="flex flex-wrap justify-between gap-3">
        <Button variant="ghost" onClick={onBack}>Back to sign in</Button>
        {!state.sent && <Button type="submit" disabled={state.busy} icon={state.busy ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}>Send reset link</Button>}
      </div>
    </form>
  )
}

function NewPasswordForm() {
  const { updatePassword } = useAccount()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [state, setState] = useState<{ busy: boolean; error: string | null }>({ busy: false, error: null })

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (password.length < PASSWORD_MIN) { setState({ busy: false, error: `Use at least ${PASSWORD_MIN} characters.` }); return }
    setState({ busy: true, error: null })
    try {
      await updatePassword(password)
      navigate('/', { replace: true })
    } catch (err) {
      setState({ busy: false, error: err instanceof AccountError ? err.message : 'That didn\'t work. Try again.' })
    }
  }

  return (
    <Panel raised className="p-5 sm:p-6">
      <form onSubmit={submit} noValidate className="space-y-4" aria-label="Set a new password">
        <PasswordField label="New password" autoComplete="new-password" value={password} onChange={setPassword} hint={`At least ${PASSWORD_MIN} characters.`} />
        {state.error && <p role="alert" className="text-sm text-[#ff8a9a]">{state.error}</p>}
        <Button type="submit" disabled={state.busy} icon={state.busy ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}>Save new password</Button>
      </form>
    </Panel>
  )
}

function MemberPanel() {
  const { user, signOut, updatePassword } = useAccount()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [pwState, setPwState] = useState<{ busy: boolean; error: string | null; saved: boolean }>({ busy: false, error: null, saved: false })

  async function changePassword(e: FormEvent) {
    e.preventDefault()
    if (password.length < PASSWORD_MIN) { setPwState({ busy: false, error: `Use at least ${PASSWORD_MIN} characters.`, saved: false }); return }
    setPwState({ busy: true, error: null, saved: false })
    try {
      await updatePassword(password)
      setPassword('')
      setPwState({ busy: false, error: null, saved: true })
    } catch (err) {
      setPwState({ busy: false, error: err instanceof AccountError ? err.message : 'That didn\'t work.', saved: false })
    }
  }

  return (
    <>
      <Panel raised className="p-5 sm:p-6">
        <p className="flex items-center gap-2 font-semibold"><Cloud size={18} className="text-neon-cyan" /> Saved to your account</p>
        <p className="mt-1 break-all text-sm text-dim">Signed in as <b className="text-ink">{user?.email ?? 'your account'}</b></p>
        <ul className="mt-4 space-y-2 text-sm text-dim">
          <li className="flex gap-2"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-neon-green" /> XP, coins and progress are awarded by DevQuest's server after it checks the game rules, so they can't be edited from the browser.</li>
          <li className="flex gap-2"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-neon-green" /> Your projects, drafts and Copilot conversations are private to you.</li>
        </ul>
        {error && <p role="alert" className="mt-3 text-sm text-[#ff8a9a]">{error}</p>}
        <Button variant="secondary" className="mt-5" disabled={busy} icon={busy ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
          onClick={async () => {
            setBusy(true)
            setError(null)
            try {
              await signOut()
              navigate('/', { replace: true })
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Sign-out failed.')
              setBusy(false)
            }
          }}>
          Sign out
        </Button>
        <p className="mt-2 text-xs text-dim">Signing out returns this browser to its guest save. Your account keeps everything.</p>
      </Panel>
      <Panel className="p-5 sm:p-6">
        <SectionTitle eyebrow="Security" title="Change password" />
        <form onSubmit={changePassword} noValidate className="space-y-4">
          <PasswordField label="New password" autoComplete="new-password" value={password} onChange={(v) => { setPassword(v); setPwState((s) => ({ ...s, saved: false })) }} hint={`At least ${PASSWORD_MIN} characters.`} />
          {pwState.error && <p role="alert" className="text-sm text-[#ff8a9a]">{pwState.error}</p>}
          {pwState.saved && <p role="status" className="text-sm text-neon-green">Password updated.</p>}
          <Button type="submit" variant="secondary" disabled={pwState.busy || !password} icon={pwState.busy ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}>Update password</Button>
        </form>
      </Panel>
    </>
  )
}

function Field({ label, value, onChange, error, hint, type = 'text', autoComplete, trailing }: {
  label: string; value: string; onChange(v: string): void; error?: string | null; hint?: string; type?: string; autoComplete?: string; trailing?: ReactNode
}) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">{label}</label>
      <div className="relative">
        <input id={id} type={type} value={value} autoComplete={autoComplete} onChange={(e) => onChange(e.target.value)} spellCheck={false}
          aria-invalid={!!error} aria-describedby={error || hint ? `${id}-help` : undefined}
          className={cn('h-11 w-full rounded-xl border bg-void/60 px-3 text-ink focus:outline-none', trailing ? 'pr-12' : null, error ? 'border-neon-red/70' : 'border-line-strong focus:border-neon-cyan/70')} />
        {trailing}
      </div>
      {(error || hint) && <p id={`${id}-help`} className={cn('mt-1.5 text-xs', error ? 'text-[#ff8a9a]' : 'text-dim')}>{error ?? hint}</p>}
    </div>
  )
}

function PasswordField(props: { label: string; value: string; onChange(v: string): void; error?: string | null; hint?: string; autoComplete: string }) {
  const [show, setShow] = useState(false)
  return (
    <Field {...props} type={show ? 'text' : 'password'} trailing={
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? `Hide ${props.label.toLowerCase()}` : `Show ${props.label.toLowerCase()}`} aria-pressed={show}
        className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-dim hover:text-ink">
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    } />
  )
}
