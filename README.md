# Daylight Personal Assistant

Daylight is a mobile-first PWA for daily priorities, app-managed reminders, habits, MBA study, career actions, content ideas, and daily and weekly reviews. It works locally. Signing in enables private cross-device sync and AI chat.

## Vercel app

The current app is `next-app/`, built with Next.js and deployed to Vercel. The dashboard now mounts directly in the Next.js document (no iframe) while its existing static interaction scripts are migrated incrementally.

Configure the Vercel project root as `next-app`. These environment variables are already configured in the connected Vercel project:

| Name | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public Supabase key, guarded by RLS |

AI chat uses Groq GPT-OSS 20B through the OpenAI-compatible Groq API. Set `GROQ_API_KEY` in Vercel Project Settings → Environment Variables for Production; keep it server-only and never add it to browser code. The assistant sends only the current chat messages to Groq. It does not send Daylight tasks, reminders, or notes. Chat is optional, memory-only, and requires a signed-in Daylight account. Groq Free includes rate limits; requests are not retained by default but may be temporarily retained for abuse and reliability monitoring. See [Groq data handling](https://console.groq.com/docs/your-data) and [current rate limits](https://console.groq.com/docs/rate-limits).

## Supabase

`supabase/migrations/` contains the schema for `public.daylight_state`. Each signed-in user can read and change only their own JSON snapshot. Supabase Realtime updates other signed-in devices.

After the Vercel URL is available, set the Supabase Auth Site URL to `https://daylight-next.vercel.app` and add `https://daylight-next.vercel.app/auth/callback` to the redirect URL allow list in Authentication → URL Configuration. This is required for email confirmation and sign-in redirects.

## Local development

From `next-app/`:

```sh
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Add the Supabase URL and publishable key to `.env.local`. Use `npm run typecheck` and `npm run build` to verify changes.

## Data and Android limits

Browser data is separated by website origin. Data from the old Netlify origin does not automatically move to Vercel. Daylight reminders are app-managed and are checked while the app is open. The PWA cannot create Samsung Clock alarms or keep unrestricted background microphone access.
