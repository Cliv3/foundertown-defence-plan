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

## How it works

- `app/index.js` — the whole game: camera view, scanning animation, verdict screen.
- `analyze()` hashes the captured photo into a stable pseudo-random result.
  Innocent is intentionally a bit more common than traitor.
- No photos are stored, uploaded, or sent anywhere. The capture stays in memory
  and is only used to seed the hash.

## Tech

Expo SDK 52 · expo-router · expo-camera · expo-haptics · expo-linear-gradient
