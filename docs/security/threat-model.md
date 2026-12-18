# Threat model

Scope: the mobile client. Server-side threats belong to the backend repository.

## Assets

Refresh and access tokens, account data, orders and addresses, the password while
it is being typed.

## Threats

| Threat | Mitigation | Residual risk |
|---|---|---|
| Token read from device storage | Keychain / Keystore, this device only | A rooted or unlocked compromised device |
| Token sent to another server | Token bound to origin; relative request paths only | None known |
| User tricked into a hostile server | Address validation, health check, explicit warning | The user can still accept it |
| Traffic interception | `https` required on the internet | No certificate pinning; local `http` is readable on the same network |
| Another app claims `donanexmobil://` | The authorization code never travels through a deep link; PKCE | Screens can be opened by other apps |
| Link performs an action | Actions need a tap | None known |
| Stolen refresh token replayed | Server rotation and reuse detection | Valid until first reuse |
| Order placed twice | Idempotency key, buttons disabled while sending | Key lives 15 minutes on the server |
| Sensitive data in logs | The app writes no tokens or passwords to logs | Third-party native logs were not audited |
| Vulnerable dependency | Dependabot alerts and security updates, dependency review on pull requests, CodeQL | Routine version updates are manual; development-only advisories remain open |

## Not verified

No penetration test and no on-device inspection of storage or traffic was done.
