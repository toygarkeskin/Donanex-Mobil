# Full test and quality audit, December 2026

Baseline: `master` at the start of the audit (the commit "docs: mention the
v0.1.0 release; ci: keep checks of earlier commits"). Fixes are on the branch
`audit/full-test`. Only this repository was changed; the backend was read, not
modified.

## Summary

- The baseline was green: 111 tests, type check, lint, expo-doctor, dependency
  audit and all three bundles.
- Three real defects were found, reproduced by failing tests and fixed. There
  are now 114 tests.
- Most screens have no automated test and most journeys have not been tried on a
  device. This app is **not** verified for production use.

## Historical test evidence

| Period (2026) | What ran | Evidence |
|---|---|---|
| 15 Nov to 27 Nov | Nothing recorded | No workflow, no test files |
| 28 Nov to 11 Dec | CI: install, type check, lint, expo-doctor. **No tests** | First workflow file and Actions runs |
| From 12 Dec | Jest suite added, then CodeQL, native builds, dependency review | Git history and Actions runs |

- GitHub Actions held 291 runs when collected, the first on 28 November.
- Failures on `master`: five runs on 12 December, after Dependabot merges, where
  expo-doctor reported package version mismatches. Later runs pass.
- Cancelled runs came from consecutive merges; the workflow setting was changed
  so this no longer happens.
- Dependabot's own update jobs failed six times. They are not tests.
- Artifacts are only the Android debug APK and the iOS Simulator app, kept seven
  days. **No test report or coverage artifact was ever uploaded**, so there is no
  coverage history.
- History was rewritten on 14 December to remove attribution lines. Contents are
  identical, commit IDs changed, so older run records point at the old IDs.

## Baseline and final results (this machine, Windows)

| Check | Baseline | After fixes |
|---|---|---|
| `npm ci` | pass | unchanged lockfile |
| `tsc --noEmit` | pass | pass |
| `expo lint` | pass | pass |
| Jest | 17 suites, 111 tests | 18 suites, 114 tests |
| Line coverage | 73.37 % | 71.13 % |
| expo-doctor | 20/20 | not re-run (no dependency change) |
| `npm audit`, signatures | 0 vulnerabilities, verified | not re-run |
| Android, iOS export | pass | pass |
| Web export | pass | not re-run |
| Documentation links | pass | pass |

Coverage counts only files that a test loads. The percentage fell because the new
session test loads more code, not because tests were removed.

## Defects found and fixed

| ID | Severity | Defect | Test that failed first |
|---|---|---|---|
| M-01 | P2 | After sign-out, if reloading the cart failed, the previous account's items and total stayed on screen | `integration/cart.test.ts` |
| M-02 | P2 | A token refresh in flight while the server address changed could store the old server's new token under the new address, and so send it there later | `integration/session.test.ts` |
| M-03 | P3 | When the server ended the session, an exported personal data file stayed in the cache until the next start | `integration/session.test.ts` |

M-02 needs a refresh to start in the short window while the address is being
changed; it was reproduced in a test, not seen on a device. Rollback for all
three is reverting the commit; no API, storage format or dependency changed.

## Contract with the backend

A script compared the 69 API calls in `src/` with the backend's 238 routes. All
have a matching method and path (the three OAuth calls are mounted under
`/oauth`). Also checked by reading both sides: the idempotency key format, the
hex tracking code (so lower-casing it is safe), and that rejecting a QR sign-in
needs no code. **Request and response fields were not compared systematically**,
and there is no automated contract test.

## Security and privacy

| Topic | Result |
|---|---|
| Secrets in Git history | No match for common key formats; GitHub secret scanning shows no alert |
| Code scanning, Dependabot | No open alert |
| Logging | No `console` call in `src/` |
| Refresh token | Keychain / Keystore on devices, bound to the issuing server |
| Web preview | Token in `localStorage`; development only, not deployed |
| Server address | https required outside the local network |

## Observability

The app sends no logs and does not use Seq. The backend gives each request an ID
(accepting `x-request-id`) and returns it in error bodies; the app neither sends
nor shows it, so a user report cannot be matched to a Seq event. Suggested: keep
`requestId` on `ApiError` and show it on error screens. The local Seq instance
answered; its events were not analysed for this audit.

## Not run

| Area | Why |
|---|---|
| Physical Android or iOS device in this audit | No device access |
| Android emulator tests | Not set up |
| iOS build or tests locally | No macOS; CI compiles only |
| End-to-end journeys | No framework |
| Offline, app lifecycle, deep links, permissions, accessibility | Need a device |
| Load and performance | Not meaningful without a device or staging |
| EAS build, store signing | Needs the owner's accounts |

## Open items

| Priority | Item |
|---|---|
| P1 before any release | Run the main journeys on real Android and iOS devices |
| P1 before any release | Production server over https and an EAS build |
| P2 | Automated contract test; response fields are not compared yet |

Closed on 14 December after this audit:

- Screen tests for orders, returns, warranty claims, addresses, support, store
  application and registration (20 suites, 129 tests).
- Request body fields of the app's write calls were compared by hand with the
  backend and match.
- Server error messages include the request ID.
- CI uploads a coverage report. It counts every file in `src/`, so it reads
  41.73 % of lines and is not comparable with the figures above.
