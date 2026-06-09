# FounderTown Defence Plan 🎭

A **party / novelty game** built with Expo. Point the front camera at a friend's
face, tap **SCAN FACE**, and the "loyalty engine" delivers a dramatic verdict:
**TRAITOR** or **INNOCENT**, complete with a confidence score and fake "evidence."

## ⚠️ It's a joke — read this

A face **cannot** tell you anything about a person's character, honesty, or
loyalty. That idea (physiognomy) is pseudoscience and has a long history of being
used to justify discrimination. This app does **not** analyze anyone. The verdict
is a deterministic hash of the photo's bytes — a fancy random number — so the same
face gets the same silly answer. Every result screen says so. Use it for laughs at
a FounderTown meetup, not for anything real.

## Run it

```bash
npm install
npx expo start
```

Then press `i` (iOS simulator), `a` (Android), or scan the QR code with the
**Expo Go** app on your phone. The camera needs a real device or simulator with
camera support; the front camera is used by default.

## Shared backend

The scoreboard is shared across everyone, not stored per-device:

- **`api/scans.js`** — a Vercel serverless function (the API). `GET` lists scans,
  `POST` adds one, `DELETE` clears the board.
- **Neon Postgres** — a `scans` table holds every saved verdict. The connection
  string lives only in the Vercel `DATABASE_URL` env var; it never ships to the app.
- **`app/storage.js`** — the client. It reads/writes `/api/scans` and keeps an
  AsyncStorage copy purely as an **offline cache**, so the board still renders
  with no signal (shown as "⚠ Offline" on the scoreboard).

For local dev against the live backend, the app defaults to the deployed URL. To
point it elsewhere, set `EXPO_PUBLIC_API_BASE` (e.g. in a `.env` file).

## How it works

- `app/index.js` — the whole game: camera view, scanning animation, verdict screen.
- `analyze()` hashes the captured photo into a stable pseudo-random result.
  Innocent is intentionally a bit more common than traitor.
- No photos are stored, uploaded, or sent anywhere. The capture stays in memory
  and is only used to seed the hash.

## Tech

Expo SDK 52 · expo-router · expo-camera · expo-haptics · expo-linear-gradient
