# Mobile security

To report a vulnerability, follow [SECURITY.md](../../SECURITY.md).

| Topic | Document |
|---|---|
| Sign-in and refresh | [authentication-flow.md](authentication-flow.md) |
| What is stored where | [token-storage.md](token-storage.md) |
| Deep links | [deep-link-security.md](deep-link-security.md) |
| Which server is trusted | [server-trust.md](server-trust.md) |
| Threats and residual risk | [threat-model.md](threat-model.md) |

## Network

- The token is sent only to the selected server; a request with an absolute URL
  is rejected.
- Plain `http` to a host on the internet is rejected.
- There is **no certificate pinning**.
- `expo config --type introspect` shows `NSAllowsArbitraryLoads: true` for iOS.
  The app rejects internet `http` itself, but the generated `Info.plist` must be
  reviewed before any App Store submission.

## Permissions

| Permission | Why |
|---|---|
| Camera | Approving a sign-in by scanning a QR code |
| Photo library | Attaching photos to a review |
| Microphone, Face ID | Not requested |

The Android manifest generated from the Expo template also declares
`SYSTEM_ALERT_WINDOW` and legacy storage permissions. The merged manifest of a
release build has not been reviewed.

## Uploads

Review photos and ticket attachments are limited by type and size in the app to
give early feedback. The server enforces the real limits.

## Deliberately absent

No root or jailbreak detection, screenshot blocking or biometric lock.
