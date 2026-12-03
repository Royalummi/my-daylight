# Daylight Personal Assistant MVP

## Architecture

This first release is a dependency-free, mobile-first installable PWA. `index.html`, `styles.css`, and `app.js` provide the dashboard and interactions; `manifest.webmanifest`, `sw.js`, and `icon.svg` support installation and an offline app shell. Data is stored locally in this browser on this device. There is no account, cloud sync, external service, or API charge.

The dashboard covers daily priorities, tasks and app-managed reminders, habits, MBA sessions, career actions, content ideas, evening reflections, and weekly reviews. Optional voice capture uses browser speech recognition when available. This release captures dictated tasks; it does not yet provide an AI conversation or voice readback.

## Android alarm boundary

This PWA cannot create guaranteed Samsung Clock alarms, keep an always-listening microphone, or run unrestricted background work. It checks reminders while the app is open/foregrounded. Browser notifications require permission and Android/browser lifecycle support. Use Samsung Clock or Gemini for dependable native alarms.

## Growth path

1. Use the local MVP and refine the daily flows.
2. Add an authenticated Node API and PostgreSQL if multi-device sync is needed.
3. Add a server-side AI endpoint only after choosing a provider/model and budget. Keep API secrets on the server, never in the PWA.
4. Consider native Android only if dependable system alarms, widgets, and background actions become essential.

The static app can be hosted on a free static hosting tier; provider quotas and custom domain fees vary. The MVP has no API cost. A future AI API is pay-as-you-go; backend and database costs depend on usage and hosting provider.

## Run

Serve this folder from localhost using any static file server (for example, `py -m http.server 8000` from this folder), or deploy it to HTTPS hosting. Localhost and HTTPS support service workers and installation.

## Install on Android

1. Publish these static files to an HTTPS static hosting service.
2. On the S25 Ultra, open the published HTTPS address in Chrome.
3. Open Chrome's menu and choose **Install app** (or **Add to Home screen**, depending on the browser version).
4. Launch Daylight from the new home-screen icon. Its offline shell is cached after the first successful visit.

The project has no build step: upload `index.html`, `styles.css`, `app.js`, `manifest.webmanifest`, `sw.js`, and `icon.svg` together, preserving their filenames.
