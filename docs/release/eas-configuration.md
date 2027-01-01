# EAS configuration

`eas.json` defines two profiles. No EAS project id or credential is stored in the
repository; the first build links the project to the owner's account. Because
`app.config.ts` is a dynamic config, EAS CLI cannot write the project id itself:
add the `extra.eas.projectId` it prints to `app.json` by hand.

| Profile | Purpose | Environment | Notes |
|---|---|---|---|
| `preview` | Internal testing | `preview` | Android APK; the server address can be changed in the app (`EXPO_PUBLIC_ALLOW_SERVER_CHANGE`) |
| `production` | Store build | `production` | Build number increments on EAS (`appVersionSource: remote`) |

A standalone build has no development computer, so define an **https** server
first. `app.config.ts` stops an EAS build without one, because the app would try
`localhost`. Set it for `production` as well:

```bash
npx eas-cli@latest env:create --environment preview --name EXPO_PUBLIC_API_URL --value https://example.com --visibility plaintext
```

```bash
npx eas-cli@latest build --profile preview --platform android
```

No EAS build has been run for this repository.

Over-the-air updates (`expo-updates`) are not configured, so there is no runtime
version policy.
