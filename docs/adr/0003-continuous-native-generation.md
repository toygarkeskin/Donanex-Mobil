# 0003. Do not commit the native projects

- Status: Accepted
- Date: 2026-12-13

## Context

The app uses only Expo modules configured through `app.json` and config plugins.

## Options considered

- Commit `ios/` and `android/`: full control, but hand-maintained upgrades.
- Generate them when needed.

## Decision

`ios/` and `android/` are ignored by git and produced by `expo prebuild` in CI and
EAS. Native behaviour is configured in `app.json`.

## Consequences

- SDK upgrades do not require merging native files.
- A native change must be expressible as a config plugin.

## Verification

The Android and iOS build workflows start from a clean checkout.
