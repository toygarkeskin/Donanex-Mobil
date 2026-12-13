# 0001. Keep the refresh token in secure storage and refresh it single-flight

- Status: Accepted
- Date: 2026-12-13

## Context

The backend rotates refresh tokens and treats a second use as theft: it revokes
the whole chain. A phone has no HttpOnly cookie, and several screens can receive
`401` at the same moment.

## Options considered

- AsyncStorage: simple, but not encrypted.
- Refresh per request: two parallel refreshes would revoke the chain.
- Secure storage with one shared refresh.

## Decision

The refresh token is stored with `expo-secure-store` together with the origin of
the server that issued it. The access token stays in memory. All callers share one
refresh; only `400`, `401` and `403` delete the token.

## Consequences

- A network failure does not sign the user out.
- A lost refresh response forces a new sign-in.
- The web preview is weaker (`localStorage`) and is for development only.

## Verification

`__tests__/unit/token-refresh.test.ts`, `__tests__/unit/token-store.test.ts`.
