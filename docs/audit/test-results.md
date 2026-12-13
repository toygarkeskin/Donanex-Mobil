# Test results

Run on the restructured code, 13 December 2026. Local runs used a clean copy of
the repository on Windows; CI runs are on
[pull request #42](https://github.com/toygarkeskin/Donanex-Mobil/pull/42).

## Commands

| Command | Result |
|---|---|
| `npx tsc --noEmit` | No errors |
| `npx expo lint` | No errors |
| `npm test -- --ci` | 17 suites, 111 tests, all passed (on `test/remaining-screens`) |
| `npx expo-doctor` | 20 of 20 checks passed |
| `npx expo install --check` | Dependencies up to date |
| `npx expo export` (Android and iOS) | Bundles built |
| `npm audit --omit=dev` | 0 vulnerabilities |
| `npm audit` | 20 moderate, all in development tooling |

## Tests by file

| File | Tests |
|---|---|
| `__tests__/unit/server-url.test.ts` | 30 |
| `__tests__/unit/token-refresh.test.ts` | 13 |
| `__tests__/unit/oauth.test.ts` | 7 |
| `__tests__/unit/after-sale.test.ts` | 5 |
| `__tests__/unit/helpers.test.ts` | 5 |
| `__tests__/unit/token-store.test.ts` | 5 |
| `__tests__/unit/server.test.ts` | 4 |
| `__tests__/unit/attachments.test.ts` | 3 |
| `__tests__/unit/data-export.test.ts` | 2 |
| `__tests__/integration/api-client.test.ts` | 12 |
| `__tests__/integration/cart.test.ts` | 3 |
| `__tests__/integration/checkout.test.ts` | 3 |
| `__tests__/integration/paginated-list.test.ts` | 3 |
| `__tests__/integration/payment.test.ts` | 5 |
| `__tests__/integration/product.test.ts` | 4 |
| `__tests__/integration/account-settings.test.ts` | 4 |
| `__tests__/integration/recovery-codes.test.ts` | 3 |

## Native builds

| Build | Result on the restructured code |
|---|---|
| Android debug APK | Compiled in CI (17 min 44 s) |
| iOS Simulator app | Compiled in CI (16 min 58 s) |

Neither CI app was installed or launched. No real payments or customer data were
used.

## On a device

13 December 2026, commit `180b880`, iPhone with Expo Go against a Donanex server
on the same Wi-Fi network (plain `http`). Reported by the owner and compared with
the server log.

| Check | Result |
|---|---|
| App opens | Worked |
| Products load | Worked |
| Sign-in | Worked |

Not tried: cart, session after restarting the app, checkout, camera and photo
permissions, sign-out, and anything on Android. Expo Go is not the standalone
app, so these results do not cover a release build.

The **web site** cannot sign in from a phone browser over `http`, because
browsers disable Web Crypto outside secure contexts. This does not affect the
mobile app.
