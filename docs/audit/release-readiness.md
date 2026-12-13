# Release readiness

**Not ready for a store release.** The code compiles for both platforms and its
automated checks pass, but only opening, product loading and sign-in have been
verified on a physical device (iPhone, Expo Go), and there is no production
backend.

- **Verified**: run and passed.
- **Implemented**: written, but not confirmed where it matters.
- **Needs improvement**: works with a known gap.
- **Blocked**: needs something only the owner can provide.

| Item | Status | Note |
|---|---|---|
| Type check, lint, tests, expo-doctor, JavaScript bundles | Verified | [Test results](test-results.md) |
| Android debug build | Verified | Compiles in CI; not installed or launched |
| iOS Simulator build | Verified | Compiles in CI; not launched |
| Token storage and refresh rules | Verified | By unit tests, not on a device |
| Server address and deep link handling | Verified | By unit tests |
| Opening, product loading, sign-in on iPhone | Verified | [In Expo Go](test-results.md#on-a-device), not a release build |
| Cart merge, checkout | Implemented | Tried on the web preview before the restructure |
| Camera, photo and file permissions | Implemented | Never exercised on a device |
| Payment provider page and return | Implemented | Not tried with a provider |
| Sign-out ending the server session | Needs improvement | Depends on the session cookie; needs a device check |
| Screen and end-to-end tests | Needs improvement | Payment, checkout, product and account screens tested; no end-to-end test |
| Accessibility | Needs improvement | See [accessibility](../quality/accessibility.md) |
| Production backend over https | Blocked | None exists |
| Signing, EAS project, developer accounts | Blocked | See [EAS configuration](../release/eas-configuration.md) |
| Store listing, privacy declarations | Blocked | Owner decision |
| Push notifications, passkey registration, loyalty payment | Not implemented | |
| Tablet layout, dark theme | Not implemented | |

## Before a release

1. Run the remaining flows on a real iPhone and all of them on an Android phone,
   and record the results.
2. Deploy the backend over https and set it as the default server.
3. Create the EAS project and signing credentials.
4. Complete the [release checklist](../release/release-checklist.md).
