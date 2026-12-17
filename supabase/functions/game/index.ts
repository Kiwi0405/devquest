// DevQuest `game` edge function: awards XP, coins, progress, achievements and skills for signed-in learners.
// Deploy from supabase/dashboard/game-function.ts (a single-file build of this folder plus the app's game engine).
import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { CommitError, handle, type StateRow } from './handler.ts'

// Prefer the new secret key (sb_secret_…); the legacy service_role JWT is the fallback while it still exists.
function secretKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>
    if (keys.default) return keys.default
  } catch { /* not set on this project */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
}

// Deployed with verify_jwt = false: the user's token is verified here (getUser), before anything is read or written.
const admin = createClient(Deno.env.get('SUPABASE_URL')!, secretKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
})

Deno.serve((req) =>
  handle(req, {
    env: (name) => Deno.env.get(name),
    now: () => new Date(),
    newId: () => crypto.randomUUID(),
    async getUser(token) {
      const { data, error } = await admin.auth.getUser(token)
      return error || !data.user ? null : { id: data.user.id, anonymous: data.user.is_anonymous === true }
    },
    async loadState(userId) {
      const { data, error } = await admin.rpc('game_state', { p_user: userId })
      if (error) throw error
      return data as StateRow | null
    },
    async commit(userId, version, payload) {
      const { data, error } = await admin.rpc('game_commit', { p_user: userId, p_version: version, p: payload })
      if (error) {
        if (/version_conflict/.test(error.message)) throw new CommitError('version_conflict')
        if (/no_profile/.test(error.message)) throw new CommitError('no_profile')
        throw new CommitError('other', error.message)
      }
      return data as number
    },
  }),
)
