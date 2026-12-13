# Account and security

**Ships.** Sign-in was seen working on an iPhone; recovery codes and account
settings have automated tests.

| Capability | Notes |
|---|---|
| Sign-up, sign-in | Password, then an e-mailed six digit code |
| Recovery codes | For when e-mail is unreachable; each works once |
| Sessions, trusted devices | Listed and removable |
| QR approval | Approve a web sign-in with the camera |
| Passkeys | List, rename, delete; registration is web only |
| Profile, password, addresses, favourites, points | |
| Data export, account deletion | Deletion needs the password and a typed confirmation |

Tokens are covered in [authentication flow](../security/authentication-flow.md)
and [token storage](../security/token-storage.md). Code: `src/features/auth/`,
`src/features/account/`.
