# 0004. Compile Android and iOS in GitHub Actions without signing

- Status: Accepted
- Date: 2026-12-13

## Context

A JavaScript bundle export does not prove that the native projects compile.

## Options considered

- EAS Build: needs an Expo account and project id in CI.
- Signed release builds: need keystores and Apple certificates.
- Unsigned builds on GitHub runners.

## Decision

Two workflows run `expo prebuild`, then Gradle `assembleDebug` on Linux and
`xcodebuild` for the iOS Simulator on macOS. No signing secret is used. The
artifacts are kept for seven days.

## Consequences

- Native compile errors fail the pull request.
- The artifacts are not releasable: the Android APK is a debug build that needs
  Metro, and a Simulator app does not run on a device.
- Neither build proves behaviour on real hardware.

## Verification

`.github/workflows/android-build.yml`, `.github/workflows/ios-build.yml`.
