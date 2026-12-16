// DEVQUEST COPILOT edge function: browser → here → LLM (Gemini or Groq free tier), streamed back as SSE.
// The AI key lives only in this function's secrets (GEMINI_API_KEY or GROQ_API_KEY). Deployed to the `devquest` project only.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { handle } from './handler.ts'

// Prefer the new secret key (sb_secret_…); the legacy service_role JWT is the fallback while it still exists.
function secretKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>
    if (keys.default) return keys.default
  } catch { /* not set on this project */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
}

// Deployed with verify_jwt = false: the platform check only understands legacy keys, so the user's token
// is verified here instead (getUser below), before any work or usage is recorded.
const admin = createClient(Deno.env.get('SUPABASE_URL')!, secretKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
})

Deno.serve((req) =>
  handle(req, {
    env: (name) => Deno.env.get(name),
    fetch,
    async getUserId(token) {
      const { data, error } = await admin.auth.getUser(token)
      return error || !data.user ? null : data.user.id
    },
    async reserve(a) {
      const { data, error } = await admin.rpc('copilot_reserve', {
        p_user: a.user, p_mode: a.mode, p_context_kind: a.contextKind, p_context_id: a.contextId, p_provider: a.provider,
        p_model: a.model, p_input_chars: a.inputChars, p_daily_limit: a.dailyLimit, p_minute_limit: a.minuteLimit,
        p_global_daily_limit: a.globalDailyLimit,
      })
      if (error) throw error
      return data
    },
    async finish(id, status, outputChars) {
      const { error } = await admin.rpc('copilot_finish', { p_id: id, p_status: status, p_output_chars: outputChars })
      if (error) throw error
    },
  })
)
