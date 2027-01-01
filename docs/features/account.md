# Account and security

**Ships.** Sign-in was seen working on an iPhone; recovery codes, the
authenticator app and account settings have automated tests.

| Capability | Notes |
|---|---|
| Sign-up, sign-in | Password, then a six digit code from an e-mail or an authenticator app |
| Authenticator app (TOTP) | Set up by link or copied key; switching it off needs the password. At sign-in the code can also be requested by e-mail. Hidden when the server does not send `totpEnabled` |
| Recovery codes | For when e-mail or the authenticator app is unreachable; each works once |
| Sessions, trusted devices | Listed and removable |
| QR approval | Approve a web sign-in with the camera |
| Passkeys | List, rename, delete; registration is web only |
| Profile, password, addresses, favourites, points | |
| Data export, account deletion | Deletion needs the password and a typed confirmation |

Tokens are covered in [authentication flow](../security/authentication-flow.md)
and [token storage](../security/token-storage.md). Code: `src/features/auth/`,
`src/features/account/`.
