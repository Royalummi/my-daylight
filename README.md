# Daylight Personal Assistant

Daylight is a mobile-first personal dashboard for daily priorities, tasks and app-managed reminders, habits, MBA study, career growth, content planning, evening reflections, and weekly reviews. The dashboard is an installable PWA. It works locally without an account; signing in enables private cross-device sync.

## Current deployment layout

- The repository root remains the existing static Netlify app and fallback.
- `next-app/` is the Next.js 16 app intended for Vercel. Configure the Vercel project root directory as `next-app`.
- `supabase/migrations/` contains the SQL migration for the account state table and its Row Level Security policies.

The Next.js app currently hosts the existing dashboard inside a same-origin frame to preserve its tested phone UI. Supabase Auth uses email/password and `@supabase/ssr`; the browser uses the public publishable key. The database stores one JSON snapshot per signed-in user in `public.daylight_state`. RLS allows each authenticated user to access only their own row. Realtime sends changes to other signed-in devices.

## Configure Vercel

Set the project root to `next-app`, framework to Next.js, and add these environment variables to Production, Preview, and Development:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key (`sb_publishable_…`) |

The publishable key is designed for browser use and is protected by RLS. Never put a Supabase `service_role` or secret key in a `NEXT_PUBLIC_` variable.

After the first Vercel URL is available, in Supabase Dashboard → Authentication → URL Configuration, set the Site URL to the production Vercel URL and add `https://<your-vercel-domain>/auth/callback` to the redirect URL allow list. Add preview URLs there only if you plan to sign up from previews.

## Local development

From `next-app/`:

```sh
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Add the two Supabase values to `.env.local`. To create a production build, run `npm run build`; to check TypeScript, run `npm run typecheck`.

## Data and privacy

Until sign-in, dashboard data stays in browser storage on that origin. Netlify and Vercel have separate browser storage, so data saved in the Netlify copy does not automatically move to the Vercel copy. Once signed in, Vercel stores the Daylight dashboard snapshot in Supabase. Chat remains optional and sends only the current conversation to the existing Netlify AI endpoint; it does not include dashboard data.

## Reminder and voice limits

Daylight reminders are app-managed and are checked while the app is open. Browser notifications depend on permission and Android/browser lifecycle behavior. The PWA cannot set Samsung Clock alarms or provide unrestricted background microphone access. Use Samsung Clock for dependable native alarms.

## Cost notes

This project uses the user's Supabase Free project and Vercel hosting. Free plan quotas and policies can change; verify current limits in the provider dashboards. AI calls use the existing Netlify AI Gateway allowance and may be subject to its quotas.
