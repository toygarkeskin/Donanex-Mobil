<div align="center">

<img src="assets/icon.png" alt="Donanex icon" width="104">

# Donanex Mobil

**The phone app of the Donanex multi-vendor hardware marketplace.**

Expo · React Native · TypeScript, one code base for iOS and Android.

[![CI](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ci.yml/badge.svg)](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ci.yml)
[![Android build](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/android-build.yml/badge.svg)](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/android-build.yml)
[![iOS build](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ios-build.yml/badge.svg)](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ios-build.yml)
[![Status](https://img.shields.io/badge/status-portfolio%20project-yellow.svg)](docs/roadmap.md)
[![Platforms](https://img.shields.io/badge/platforms-iOS%20%7C%20Android-lightgrey.svg)](#platform-support)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[🇹🇷 Türkçe](README.tr.md) · [Screenshots](#screenshots) · [What works today](#what-works-today) · [Getting started](#getting-started) · [Documentation](docs/README.md) · [Contributing](CONTRIBUTING.md)

</div>

---

> **Project status: a portfolio and school project, and it runs.** Browsing, the
> cart, sign-in and checkout with simulated payment are implemented against the
> real Donanex server. No real sales happen, the app is in no store, and most
> flows have not been verified on a phone. [What works today](#what-works-today)
> is the honest table; the [roadmap](docs/roadmap.md) is where the rest sits.

## What is Donanex Mobil?

A shop for computer hardware with many sellers, in your pocket. It uses the same
API as the Donanex website and has no server of its own; the backend and website
are in [toygarkeskin/Donanex](https://github.com/toygarkeskin/Donanex). The
interface is Turkish.

It is built around three commitments:

1. **The server decides.** Price, stock, discounts and payment state are never
   computed by the phone. A changed price has to be confirmed again.
2. **Tokens stay where they belong.** The access token lives in memory, the
   rotating refresh token in Keychain / Keystore, and it is sent only to the
   server that issued it.
3. **Claims are checked.** Both native projects compile in CI, and the documents
   separate what is tested from what merely exists.

## Screenshots

<table>
  <tr>
    <td width="25%"><img src="docs/screenshots/home.png" alt="Home screen with search, category shortcuts and a banner"></td>
    <td width="25%"><img src="docs/screenshots/products.png" alt="Product list with search and category filters"></td>
    <td width="25%"><img src="docs/screenshots/product.png" alt="Product page with price, photo and stock"></td>
    <td width="25%"><img src="docs/screenshots/info.png" alt="Help and information pages"></td>
  </tr>
  <tr>
    <td align="center">Home</td>
    <td align="center">Products</td>
    <td align="center">Product</td>
    <td align="center">Help</td>
  </tr>
</table>

The pictures are the web preview of the app at phone size, running on demo data
from a local server. They are not photographs of a device.

## What works today

"Tested" means an automated test exists. On a real device only opening, product
loading and sign-in have been verified (iPhone, Expo Go). Details:
[feature verification](docs/audit/feature-verification.md).

| Area | Works now | Tested | Not built yet |
|---|---|---|---|
| **Storefront** | Slider, categories, brands, stores, search, filters, variants, reviews, questions, recommendations | Variant choice and quantity | Offline browsing |
| **Cart** | Guest cart, merge at sign-in, coupons | Request ordering, merge, load failure | Offline cart |
| **Checkout** | Price-change confirmation, loyalty points, simulated or provider payment page, tracking code | Checkout, points, payment and address screens | — |
| **Sign-in** | E-mailed code, authenticator app, recovery codes, QR approval, sessions, trusted devices | Token rules, recovery-code sign-in | Passkey sign-in and registration |
| **Account** | Addresses, favourites, points, data export, account deletion | Settings and address screens | — |
| **After the sale** | Orders, cancellation, returns, warranty, notifications, support tickets | Order, return, warranty and support screens | Push notifications, PDF attachment download |
| **Server address** | Change it in development and test builds; checks before it is used | Yes | Universal / App Links |

Store and admin panels stay on the website.

## Platform support

| | iOS | Android |
|---|---|---|
| Minimum | iOS 16.4 | Android 7 |
| Compiled in CI | ✅ Simulator app | ✅ debug APK |
| Run by a person | Expo Go on an iPhone: opening, products, sign-in | Not yet |
| Packages | none | none |

The latest tagged release is [v1.0.0](https://github.com/toygarkeskin/Donanex-Mobil/releases/tag/v1.0.0),
with source code only: no installable package and no store build. Signing and
publishing need the owner's accounts
([release readiness](docs/audit/release-readiness.md)).

## Getting started

You need Node 26, npm, a running Donanex server
(`docker compose up -d`, port 8090) and Expo Go on your phone.

```bash
git clone https://github.com/toygarkeskin/Donanex-Mobil.git
cd Donanex-Mobil
npm ci
npx expo start
```

Scan the QR code. Other network setups, the web preview and Windows notes are in
[getting started](docs/development/getting-started.md) and
[troubleshooting](docs/development/troubleshooting.md). Settings are in
[configuration](docs/development/configuration.md).

### Checks

```bash
npx tsc --noEmit
npx expo lint
npm test
npx expo-doctor
node scripts/check-docs.mjs
```

### Native builds

| Platform | Locally | Guide |
|---|---|---|
| Android | `npx expo prebuild --platform android`, then `./gradlew assembleDebug` in `android/` | [Android](docs/release/android-build.md) |
| iOS | `npx expo run:ios` (macOS, Xcode 26.4+) | [iOS](docs/release/ios-build.md) |
| EAS | `preview` and `production` profiles; needs an https server | [EAS](docs/release/eas-configuration.md) |

## Architecture at a glance

```text
┌──────────────────────────────────────────────────────────┐
│  Screens            src/app        (Expo Router)          │
├──────────────────────────────────────────────────────────┤
│  Features           src/features                          │
│    auth · account · cart · catalog · orders · support     │
├──────────────────────────────────────────────────────────┤
│  Shared             src/lib · components · hooks · theme  │
│    HTTP client, server address, secure storage, format    │
└───────────────────────────┬──────────────────────────────┘
                            │  REST /api · OAuth 2.1 + PKCE /oauth
┌───────────────────────────┴──────────────────────────────┐
│  Donanex server     toygarkeskin/Donanex                  │
│    prices, stock, orders, payments, sessions              │
└──────────────────────────────────────────────────────────┘
```

More: [architecture](docs/architecture/overview.md),
[decision records](docs/adr/README.md),
[API contracts](docs/api/api-contracts.md),
[authentication flow](docs/security/authentication-flow.md).

## Project structure

```text
.github/         workflows, issue and pull request templates
__tests__/       unit and integration tests
assets/          icons and splash image
docs/            documentation
demo/            read-only browser demo: build script and server files
scripts/         repository checks
src/
  app/           screens; file names are public paths and deep links
  features/      account, auth, cart, catalog, orders, support
  components/    shared UI
  content/       static information pages
  hooks/         shared hooks
  lib/           HTTP client, server address, storage, formatting
  theme/         colours and spacing
```

## Documentation

| Start with | Then |
|---|---|
| [Documentation index](docs/README.md) | [Roadmap](docs/roadmap.md) |
| [Getting started](docs/development/getting-started.md) | [Threat model](docs/security/threat-model.md) |
| [Changelog](CHANGELOG.md) | [Glossary](docs/glossary.md) |

## Contributing

Fixes, device test reports and suggestions are welcome: see
[CONTRIBUTING.md](CONTRIBUTING.md) and the
[code of conduct](CODE_OF_CONDUCT.md).

## Security

Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md), not
in an issue.

## Known limitations

- Only some screens have tests and there is no end-to-end test; most flows have
  not been verified on a real device.
- No push notifications; notifications are an in-app list.
- Passkey registration, PDF attachment download and store panels are web only.
- Portrait and light theme only; Turkish interface only.
- No production server, certificate pinning or crash reporting.

## License

[MIT](LICENSE). Developer: [Toygar Keskin](https://github.com/toygarkeskin).
