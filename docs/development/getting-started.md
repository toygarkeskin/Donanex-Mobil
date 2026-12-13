# Getting started

## Requirements

- Node 26 (the version CI uses) and npm.
- A running [Donanex](https://github.com/toygarkeskin/Donanex) backend:
  `docker compose up -d`, which serves `http://localhost:8090`.
- Expo Go on a phone, or a development build.

## Run

```bash
npm ci
npx expo start
```

Scan the QR code with Expo Go. The app finds the computer running Expo and calls
it on port 8090. On iPhone, Expo Go asks for the same Expo account on the phone
and the computer (`npx expo login`).

If the phone cannot reach the computer (firewall, guest network), run
`node scripts/tunel.js` in the backend repository and enter the printed https
address on the **Hesabım → Sunucu adresi** screen. If Expo Go cannot reach Metro
either, use `npx expo start --tunnel`.

Demo accounts receive their sign-in codes in Mailpit at `http://localhost:8093`,
not in a real mailbox.

## Web preview

`npx expo start` and **w** shows the interface but no data: on web the app calls
the page's own origin and the backend sends no CORS headers. A proxy that
forwards `/api` and `/oauth` to port 8090 is needed; this repository has none.

## Checks

```bash
npx tsc --noEmit
npx expo lint
npm test
npx expo-doctor
node scripts/check-docs.mjs
```

## Rules

- Add packages with `npx expo install <package>`.
- Do not create `ios/` or `android/` by hand; configure native behaviour in
  `app.json`.

Problems: [troubleshooting.md](troubleshooting.md).
