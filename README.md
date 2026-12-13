<div align="center">

<img src="assets/icon.png" alt="Donanex icon" width="96">

# Donanex Mobil

**The phone app of the Donanex multi-vendor hardware marketplace, built with Expo, React Native and TypeScript.**

[![CI](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ci.yml/badge.svg)](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ci.yml)
[![Android build](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/android-build.yml/badge.svg)](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/android-build.yml)
[![iOS build](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ios-build.yml/badge.svg)](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ios-build.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

[Türkçe](README.tr.md) · [Features](#features) · [What works today](#what-works-today) · [Getting started](#getting-started) · [Documentation](docs/README.md) · [Contributing](CONTRIBUTING.md)

</div>

> **Project status:** a portfolio and school project. No real sales happen and
> payment is simulated. The app is not published in any store. The interface is
> Turkish.

The app uses the **same API** as the Donanex website; it has no server of its own.
The backend and website are in
[toygarkeskin/Donanex](https://github.com/toygarkeskin/Donanex).

## Screenshot

<img src="docs/screenshots/home-screen.png" alt="Donanex Mobil home screen" width="260">

Home screen in the web preview, taken before the current category grid was
introduced. It does not show how the app looks on a device.

## Features

| Area | What the app does |
|---|---|
| Storefront | Home slider and banners, categories, brands, stores, search, filters, product variants and galleries, reviews with photos, questions and answers, recommendations |
| Shopping | Guest cart, merge into the account at sign-in, coupons, checkout with price-change confirmation, simulated or provider payment page, one-time tracking code |
| Account | Sign-up, sign-in with e-mailed code, recovery codes, sessions and trusted devices, QR sign-in approval, passkey list and removal, addresses, favourites, points, data export, account deletion |
| After the sale | Orders, cancellation, returns, warranty claims, notifications and preferences, support tickets with attachments, store application |

Store and admin panels stay on the website.

## What works today

"Tested" means an automated test exists. On a real device only opening, product
loading and sign-in have been verified (iPhone, Expo Go). Details:
[feature verification](docs/audit/feature-verification.md).

| Area | Code | Tested | Not built |
|---|---|---|---|
| Sign-in, token refresh and storage | yes | rules, client, recovery-code sign-in | Passkey sign-in and registration |
| Server address and payment URL checks | yes | yes | Universal / App Links |
| Cart | yes | request ordering, guest id, page merging | Offline cart |
| Checkout and orders | yes | checkout and payment screens, return rules | Paying with loyalty points |
| Catalogue, account, support screens | yes | variant choice, account settings | Push notifications, PDF attachment download |
| Android and iOS native projects | compile in CI | — | Signed builds, store release |

## Technology

Expo SDK 58, React Native 0.88, React 19.3, TypeScript 6 (strict), Expo Router,
React Context, `expo-secure-store`, AsyncStorage, Jest.

## Architecture

```mermaid
flowchart LR
  screens["src/app (screens)"] --> features["src/features"]
  features --> lib["src/lib"]
  lib --> api["Donanex API"]
```

```text
__tests__/       unit and integration tests
assets/          icons and splash image
docs/            documentation
scripts/         repository checks
src/
  app/           routes (public paths and deep links)
  components/    shared UI
  content/       static information pages
  features/      account, auth, cart, catalog, orders, support
  hooks/         shared hooks
  lib/           HTTP client, server address, storage, formatting
  theme/         colours and spacing
```

More: [architecture](docs/architecture/overview.md),
[project structure](docs/architecture/project-structure.md),
[decision records](docs/adr/README.md).

## Backend integration

REST under `/api`, OAuth under `/oauth`. The server decides price, stock,
discounts, totals and payment state. Orders carry an idempotency key, and a
changed price must be confirmed before an order is created. See
[API contracts](docs/api/api-contracts.md) and
[backend integration](docs/api/backend-integration.md).

## Authentication

OAuth 2.1 authorization code with PKCE (client `donanex-mobil`), followed by an
e-mailed code. The access token stays in memory; the rotating refresh token is in
Keychain / Keystore and is sent only to the server that issued it. See
[authentication flow](docs/security/authentication-flow.md).

## Getting started

Requirements: Node 26, npm, a running Donanex backend
(`docker compose up -d`, port 8090) and Expo Go on your phone.

```bash
npm ci
npx expo start
```

Scan the QR code. Other network setups, the web preview and Windows notes are in
[getting started](docs/development/getting-started.md) and
[troubleshooting](docs/development/troubleshooting.md). Configuration:
[configuration](docs/development/configuration.md).

## Testing

```bash
npx tsc --noEmit
npx expo lint
npm test
npx expo-doctor
node scripts/check-docs.mjs
```

See [testing strategy](docs/development/testing-strategy.md) and the latest
[results](docs/audit/test-results.md).

## Android build

CI compiles a debug APK on every pull request. Locally, with a JDK and the Android
SDK:

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleDebug
```

The debug APK needs Metro running. [Details](docs/release/android-build.md).

## iOS build

CI compiles an unsigned iOS Simulator app. Locally this needs macOS and Xcode 26.4
or newer:

```bash
npx expo run:ios
```

A Simulator build says nothing about real devices. [Details](docs/release/ios-build.md).

## EAS builds

`eas.json` has `preview` and `production` profiles. A standalone build needs
`EXPO_PUBLIC_API_URL` set to an https server. No EAS build has been run.
[Details](docs/release/eas-configuration.md).

## Security

Read [mobile security](docs/security/mobile-security.md) and the
[threat model](docs/security/threat-model.md). Report vulnerabilities as described
in [SECURITY.md](SECURITY.md).

## Known limitations

- Only some screens have tests and there is no end-to-end test; most flows
  have not been verified on a real device.
- No push notifications; notifications are an in-app list.
- Passkey registration, PDF attachment download and store panels are web only.
- Portrait and light theme only; Turkish interface only.
- No production server, certificate pinning or crash reporting.

## Documentation

Everything is indexed in [docs/](docs/README.md), including the
[roadmap](docs/roadmap.md) and [release readiness](docs/audit/release-readiness.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and the
[code of conduct](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE). Developer: [Toygar Keskin](https://github.com/toygarkeskin).
