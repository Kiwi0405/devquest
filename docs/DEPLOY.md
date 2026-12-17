# Deploying DevQuest to Vercel (free)

DevQuest is a static single-page app: Vercel only serves the built files. Accounts, XP and Copilot run in your own
Supabase project (`jwtnhzwkfnczcwwbdnsa`), which is already set up. Everything below stays on free plans ($0).

You do this in **your own** Vercel account. Claude can't sign in to Vercel for you.

## 1. Import the repository
1. Go to vercel.com and sign up with GitHub (Hobby plan, free; no card needed).
2. **Add New… → Project**, pick the `devquest` repository, then **Import**.
3. Leave the settings Vercel detects: Framework **Vite**, Build command `npm run build`, Output directory `dist`.
   `vercel.json` in the repo sets these too, plus the security headers and the rule that makes deep links like
   `/missions/forest-roots-1` work.

## 2. Add the two environment variables
Still on the import screen, open **Environment Variables** and add:

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://jwtnhzwkfnczcwwbdnsa.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | your **publishable** key: Supabase → Project Settings → API Keys (starts with `sb_publishable_`) |

Both are public by design (they end up in the browser). **Never** add the `service_role` / secret key, or any AI key, to
Vercel: the AI key lives only in the Supabase Edge Function secrets.

Then press **Deploy**. When it finishes, note your address, e.g. `https://devquest-xyz.vercel.app`.

## 3. Tell Supabase about the new address
Supabase → your DevQuest project → **Authentication → URL Configuration**:
- **Site URL**: your Vercel address, e.g. `https://devquest-xyz.vercel.app`
- **Redirect URLs**: add `https://devquest-xyz.vercel.app/**` (keep `http://localhost:5173/**` for local development)

This makes the sign-up confirmation and password-reset emails open the deployed app.

## 4. Check the live site
1. Open the address in a private window: the intro screen appears with no errors.
2. Start as a guest, clear Foundation Forest mission 1: you get +50 XP.
3. Reload `/missions/forest-roots-1` directly: the page opens (no 404).
4. Open Copilot in the Code Arena and ask something: you get an answer.
5. Sign in with your account (or sign up and confirm the email): the email link opens your Vercel address.
6. On your phone, open the address: **Install** appears in Settings → Install & offline (or Share → Add to Home Screen on iPhone).

If something fails, the browser console (F12) shows a message; a `Content Security Policy` message means a header in
`vercel.json` blocks something, so send it to Claude rather than removing the header.

## Updating
Every push to `main` deploys automatically. Open copies of the app offer "new version: Reload".
