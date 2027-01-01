# Madadgar — Production Deployment Runbook (GitHub + Vercel + Supabase)

## 1. Push Repository to GitHub
```bash
git init
git branch -M main
git remote add origin https://github.com/shezi-khan/Madadgar.git
git add .
git commit -m "feat: complete Madadgar MVP"
git push -u origin main
```
Ensure `.env.local` and all `.env*.local` files remain git-ignored.

## 2. Provision & Migrate Production Supabase Project
1. Create or select the `Madadgar` project inside your Supabase organization.
2. Apply all SQL migrations in order:
   - `supabase/migrations/20270101000001_schema_and_postgis.sql`
   - `supabase/migrations/20270101000002_triggers_and_search_rpc.sql`
   - `supabase/migrations/20270101000003_rls_and_storage.sql`
3. Verify RLS and storage buckets (`avatars`, `provider-portfolio`, `request-images`) by executing `supabase/tests/rls_access_control.sql`.
4. In **Supabase Dashboard → Authentication → URL Configuration**:
   - Set **Site URL** to your production Vercel URL (e.g., `https://madadgar.vercel.app`).
   - Add **Redirect URLs**:
     - `http://localhost:3000/**`
     - `https://*.vercel.app/**`
     - `https://madadgar.vercel.app/**`

## 3. Connect GitHub & Environment Variables on Vercel
1. Link `shezi-khan/Madadgar` to the `madadgar` Vercel project (Framework Preset: **Next.js**, Root Directory: `.`).
2. Connect the Vercel Supabase integration or configure the following variables in **Vercel → Project Settings → Environment Variables** (Production & Preview):
   - `NEXT_PUBLIC_APP_URL` = `https://<your-production-domain>`
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://<project-ref>.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `SUPABASE_SECRET_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`) — **Secret / Server-only**
   - `OPENROUTER_API_KEY` — **Secret / Server-only**
   - `OPENROUTER_MODEL` = `openai/gpt-4o-mini` (or preferred active OpenRouter model)
   - `OPENROUTER_APP_NAME` = `Madadgar`
   - `OPENROUTER_SITE_URL` = `https://<your-production-domain>`

## 4. Post-Deployment Smoke Verification
1. Check `GET https://<your-production-domain>/api/health` — verify `"status": "ok"`, `"supabaseConfigured": true`, `"databaseReachable": true`, and `"aiAssistantConfigured": true`.
2. Register a test provider account, complete `/provider/onboarding`, upload a portfolio photo, approve via `/admin/providers`, and confirm the profile appears in `/search` for its declared locality.
3. Submit a customer request with an image, advance status through completion confirmation, submit a 1–5 star review, and verify rating aggregates update.
4. Open **Madadgar Assistant** and confirm a live OpenRouter response in English and Roman Urdu without any API key appearing in browser DevTools network requests.
