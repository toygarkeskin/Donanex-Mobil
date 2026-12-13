# EAS configuration

`eas.json` defines two profiles. No EAS project id or credential is stored in the
repository; the first build links the project to the owner's account.

| Profile | Purpose | Environment | Notes |
|---|---|---|---|
| `preview` | Internal testing | `preview` | Android APK |
| `production` | Store build | `production` | Build number increments on EAS (`appVersionSource: remote`) |

A standalone build has no development computer, so define an **https** server
first, otherwise the app tries `localhost`:

```bash
npx eas-cli@latest env:create --environment preview --name EXPO_PUBLIC_API_URL --value https://example.com --visibility plaintext
```

```bash
npx eas-cli@latest build --profile preview --platform android
```

No EAS build has been run for this repository.

Over-the-air updates (`expo-updates`) are not configured, so there is no runtime
version policy.
