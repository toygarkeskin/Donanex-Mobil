# Device compatibility

| Target | Compiles | Run and verified |
|---|---|---|
| Android (native debug) | Yes, debug APK in CI | Not run on a device or emulator |
| iOS Simulator | Yes, in CI | The CI app was built, not launched |
| Expo Go, iPhone | — | 13 December 2026, `180b880`: the app opened, products loaded and sign-in worked ([results](../audit/test-results.md#on-a-device)) |
| Expo Go, Android | — | Not tried |
| iPad | `supportsTablet: true` | No tablet layout, not tried |
| Web | Exported for development | Main flows tried before the restructure |

- Portrait only, light theme only.
- Minimum versions are the Expo SDK 58 defaults: Android 7, iOS 16.4.

To check on real devices: secure storage, the server session after sign-out,
returning from the payment browser on Android, camera and photo permissions,
keyboard behaviour.
