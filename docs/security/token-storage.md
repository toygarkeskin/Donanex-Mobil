# Token and data storage

| Data | Where |
|---|---|
| Refresh token, with the origin of the issuing server | Keychain / Keystore through `expo-secure-store`, `WHEN_UNLOCKED_THIS_DEVICE_ONLY` |
| Access token | Memory only |
| Guest cart id, chosen server address | AsyncStorage (not secret) |
| Password, card data | Never stored |
| Personal data export | Cache directory; deleted at sign-out and at the next start |
| Protected attachment images | Memory cache only |

On iOS the Keychain survives uninstalling an app. The first start after an
installation therefore deletes any stored token.

In the web preview `expo-secure-store` is unavailable and the token falls back to
`localStorage`. That build is for development only. The read-only browser demo
(`EXPO_PUBLIC_DEMO=1`) uses `sessionStorage`, so the token goes with the tab; it
belongs to a shared example account that cannot change anything.

Updating from a version that stored the bare token requires **one new sign-in**.
