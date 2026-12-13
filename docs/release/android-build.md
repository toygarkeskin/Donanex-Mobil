# Android build

## In CI

`.github/workflows/android-build.yml` runs on Ubuntu with Temurin 17:

1. `npm ci`
2. `npx expo prebuild --platform android --no-install`
3. `./gradlew assembleDebug` in `android/`
4. Fails if `app-debug.apk` is missing; uploads it as `donanex-android-debug`
   for seven days.

The APK is signed with the debug keystore from the template. It loads JavaScript
from Metro, so start `npx expo start` before opening it. It is not a release.

## Locally

Needs a JDK and the Android SDK.

```bash
npx expo prebuild --platform android
cd android
./gradlew assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`. The generated
`android/` folder is ignored by git.

## Platform versions

Expo SDK 58 supports Android 7 and newer (compileSdk 37, targetSdk 36).
