# Daylight Android app

This is the native React Native app, separate from the existing Next.js PWA in `../next-app`.

## Current MVP

- Today, Plan, Growth, and Review tabs.
- Daily priorities, tasks, habits, MBA study sessions, career actions, content ideas, and daily/weekly reviews saved on this phone.
- Tap-to-speak task capture with a transcript you can review before adding.
- Read-aloud of the day plan using the phone's speech engine.
- Supabase sign-in and consent-based AI chat through the existing Vercel Groq endpoint.
- App-managed scheduled notifications for timed tasks.
- Android Clock integration for creating a real alarm. Daylight hands the time and label to Samsung Clock, where you confirm and manage it.

Voice recognition starts only when you tap the mic, and the transcript is shown for review before it is saved. Daylight does not keep the microphone running in the background. Recognition uses Android's selected speech service; offline processing depends on that service and its language models. Tasks, habits, study tracking, and reviews stay on this phone; cross-device Supabase data sync is not connected yet. Chat history stays in memory for the current visit, and the Groq key remains on the Vercel server.

## Run locally

```sh
npm install
npx expo start
```

Voice recognition and native alarm/notification integrations need an Android development build; Expo Go is not enough for those native modules. For a local development build, connect a device with USB debugging enabled and run:

```sh
npx expo run:android
```

## Build an installable APK with EAS

Install the EAS CLI and sign in to an Expo account:

```sh
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

The `preview` profile produces an installable APK. Expo's Free plan includes a limited monthly allowance of lower-priority cloud builds; there is no hosting fee for the APK itself. The build service may queue while its free capacity is busy.

## Reminders and alarms

Timed Daylight reminders are Android notifications. Android can defer them when exact-alarm access is off; the Plan screen offers a setting shortcut for closer-timed notifications. The separate Samsung Clock action hands the selected task time to Android's alarm app for the user to confirm. Daylight cannot edit, snooze, or cancel an alarm after Clock creates it.

