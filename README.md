# Daylight Personal Assistant MVP

## Architecture

Daylight is a mobile-first installable PWA. The dashboard and personal tracking data run in the browser; priorities, tasks, habits, MBA study, career actions, content ideas, and reviews are stored locally on this device. Netlify publishes the static app from `dist/` and runs the optional AI endpoint as a serverless function.

## Optional AI companion

The chat is off until the user enables it on the device. Only messages in the current conversation are sent to the Netlify Function, which calls Gemini through Netlify AI Gateway. Chat history is kept in memory only and is cleared on refresh or when AI chat is disabled. The function limits message lengths, output size, and requests per IP. The app does not send tasks, notes, reminders, or dashboard data to the model. AI replies can be wrong; review them before acting.

The Netlify AI Gateway needs a production deploy before it can serve requests. `@google/genai` is installed during the Netlify build. No provider API key is stored in the browser; the gateway injects its runtime credentials. The model can be changed with the Netlify site environment variable `DAYLIGHT_AI_MODEL` (default `gemini-3.1-flash-lite`). Netlify's free plan has a shared AI rate limit and credit usage; model rates and plan details can change. See [Netlify AI feature pricing](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/pricing-for-ai-features/).

## Mobile layout and Netlify badge

On phones, Daylight uses focused Today, Growth, Reviews, and AI chat destinations with a fixed bottom navigation bar. The Netlify Free-plan badge is injected into an iframe and cannot be switched off in project settings on Free. The site's `script-src 'self'` Content Security Policy blocks that inline badge script while keeping Daylight's own same-origin scripts available.

The dashboard covers daily priorities, tasks and app-managed reminders, habits, MBA sessions, career actions, content ideas, evening reflections, and weekly reviews. Optional voice capture uses browser speech recognition when available. This release captures dictated tasks; it does not yet provide an AI conversation or voice readback.

## Android alarm boundary

This PWA cannot create guaranteed Samsung Clock alarms, keep an always-listening microphone, or run unrestricted background work. It checks reminders while the app is open/foregrounded. Browser notifications require permission and Android/browser lifecycle support. Use Samsung Clock or Gemini for dependable native alarms.

## Growth path

1. Keep refining the daily flows based on use.
2. Add account-based sync only if multi-device access is needed.
3. Consider native Android only if dependable system alarms, widgets, and background actions become essential.

The static app can be hosted on a free static hosting tier; provider quotas and custom domain fees vary. The MVP has no API cost. A future AI API is pay-as-you-go; backend and database costs depend on usage and hosting provider.

## Run

Serve this folder from localhost using any static file server (for example, `py -m http.server 8000` from this folder), or deploy it to HTTPS hosting. Localhost and HTTPS support service workers and installation.

## Install on Android

1. Publish these static files to an HTTPS static hosting service.
2. On the S25 Ultra, open the published HTTPS address in Chrome.
3. Open Chrome's menu and choose **Install app** (or **Add to Home screen**, depending on the browser version).
4. Launch Daylight from the new home-screen icon. Its offline shell is cached after the first successful visit.

The project has no build step: upload `index.html`, `styles.css`, `app.js`, `manifest.webmanifest`, `sw.js`, and `icon.svg` together, preserving their filenames.
