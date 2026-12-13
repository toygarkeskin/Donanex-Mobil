# iOS build

## In CI

`.github/workflows/ios-build.yml` runs on a macOS 26 runner with the newest
Xcode 26:

1. `npm ci`
2. `npx expo prebuild --platform ios --no-install`
3. `pod install`
4. Reads the workspace name and checks that the matching scheme exists.
5. `xcodebuild` for the iOS Simulator, Release configuration, signing disabled.
6. Fails if no `.app` is produced; uploads `donanex-ios-simulator` for seven days.

No Apple account, certificate or provisioning profile is used.

A Simulator build says nothing about a real device: camera, secure storage,
performance and signing are untested by it.

## Locally

Needs macOS with Xcode 26.4 or newer and CocoaPods.

```bash
npx expo run:ios
```

## Platform versions

Expo SDK 58 supports iOS 16.4 and newer.
