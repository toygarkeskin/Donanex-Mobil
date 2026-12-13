# Build overview

| Kind | How | Signing | What it proves | What it does not |
|---|---|---|---|---|
| Expo Go | `npx expo start` | none | JavaScript runs on a phone | The app's own native configuration |
| Development build | `npx expo run:android` / `run:ios` | debug | Native configuration on a device or emulator | Release behaviour |
| CI native check | GitHub Actions | none | Both native projects compile | Behaviour on any device |
| EAS build | `eas build` | managed by EAS | A distributable binary | Store acceptance |
| Store release | `eas submit` | store accounts | — | Not done for this project |

Details: [android-build.md](android-build.md), [ios-build.md](ios-build.md),
[eas-configuration.md](eas-configuration.md),
[release-checklist.md](release-checklist.md).
