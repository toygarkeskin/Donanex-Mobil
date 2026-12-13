# Donanex Mobil documentation

These documents describe how the app is built and what has been checked. **They
are not a feature list.** What works is recorded in two places, both kept
current:

- the [README's *What works today*](../README.md#what-works-today) table
- [feature verification](audit/feature-verification.md), feature by feature

`node scripts/check-docs.mjs` checks every relative link and `#fragment`; run it
before calling a documentation change finished. Where a document and the code
disagree about what exists, the code is what you get.

## Start here

New to the project? Read in this order:

1. [Getting started](development/getting-started.md): run it on your phone
2. [Architecture overview](architecture/overview.md): the whole app on one page
3. [Authentication flow](security/authentication-flow.md): how sign-in works
4. [Threat model](security/threat-model.md): what is being protected
5. [Roadmap](roadmap.md): what is done and what is not

## Map

### Features

| Document | Contents |
|---|---|
| [storefront.md](features/storefront.md) | Home, products, variants, stores |
| [cart-checkout.md](features/cart-checkout.md) | Cart, checkout, payment |
| [account.md](features/account.md) | Sign-in, recovery, settings |
| [after-sale.md](features/after-sale.md) | Orders, returns, warranty, support |

### Architecture

| Document | Contents |
|---|---|
| [overview.md](architecture/overview.md) | Layers and data flow |
| [project-structure.md](architecture/project-structure.md) | Where code lives |
| [adr/](adr/README.md) | Decision records |

### API

| Document | Contents |
|---|---|
| [api-contracts.md](api/api-contracts.md) | Endpoints the app calls |
| [backend-integration.md](api/backend-integration.md) | Server address, headers, errors |

### Security

| Document | Contents |
|---|---|
| [mobile-security.md](security/mobile-security.md) | Overview |
| [authentication-flow.md](security/authentication-flow.md) | OAuth 2.1 with PKCE |
| [token-storage.md](security/token-storage.md) | Where secrets are kept |
| [deep-link-security.md](security/deep-link-security.md) | `donanexmobil://` |
| [server-trust.md](security/server-trust.md) | Which server receives what |
| [threat-model.md](security/threat-model.md) | Threats and answers |

### Interface

| Document | Contents |
|---|---|
| [design-system.md](ui/design-system.md) | Colours, spacing, components |
| [information-architecture.md](ui/information-architecture.md) | Screens and routes |

### Development

| Document | Contents |
|---|---|
| [getting-started.md](development/getting-started.md) | Setup and first run |
| [configuration.md](development/configuration.md) | Settings and environment |
| [testing-strategy.md](development/testing-strategy.md) | What is tested and how |
| [troubleshooting.md](development/troubleshooting.md) | Common problems |
| [glossary.md](glossary.md) | Turkish terms used in the code |

### Quality and release

| Document | Contents |
|---|---|
| [accessibility.md](quality/accessibility.md) | What is in place, what is not checked |
| [device-compatibility.md](quality/device-compatibility.md) | Compiled and tried |
| [performance.md](quality/performance.md) | Measurements and limits |
| [build-overview.md](release/build-overview.md) | [Android](release/android-build.md), [iOS](release/ios-build.md), [EAS](release/eas-configuration.md), [checklist](release/release-checklist.md) |

### Audit

[Reference analysis](audit/reference-analysis.md) ·
[inventory](audit/repository-inventory.md) ·
[findings](audit/initial-findings.md) ·
[test results](audit/test-results.md) ·
[quality report](audit/quality-report.md) ·
[release readiness](audit/release-readiness.md) ·
[full audit, December 2026](audit/full-audit-2026-12.md)
