# Findings

## First audit (pull request #40)

Line numbers in that audit referred to `a933379`; files have since been renamed,
so current paths are given.

| # | Severity | Finding | Resolution |
|---|---|---|---|
| S1 | High | A stored refresh token could be sent to a newly chosen server | Token bound to its issuer (`features/auth/token-store.ts`) |
| S2 | Medium | Server address accepted internet `http`, credentials and paths | `lib/server-url.ts`, confirmation, health check |
| S3 | Medium | An absolute URL could carry the `Authorization` header elsewhere | Relative paths only |
| S4 | Low | Personal data export stayed in the cache | Deleted at sign-out and next start |
| S5 | Low | iOS Keychain kept the session across reinstall | Cleared on first start |
| C1 | High | Any refresh error, including being offline, deleted the token | Only `400`, `401`, `403` |
| C2 | Medium | A running refresh could write a token after sign-out | Sign-out waits |
| C3 | Medium | A network error on `/me` showed the user as signed out | Fixed |
| C4 | Medium | Requests had no timeout | 20 s, uploads 90 s |
| C5 | Medium | Cart tab could spin forever after an order | Fixed |
| C6 | Medium | A failed cart load looked like an empty cart; responses could overwrite each other | Ordering and error state |
| C7 | Medium | Late responses of an old filter mixed into a new list; a page could be requested twice | `hooks/use-paginated-list.tsx` |
| C8 | Medium | A rejected QR code was resubmitted while still in view | Fixed |
| C9 | Medium | On Android, payment state could be read before the browser closed | Fixed; not verified on a device |
| C10 | Low | Network errors looked like "no reviews / questions yet" | Fixed |

## Second audit (this branch)

| # | Severity | Finding | Resolution |
|---|---|---|---|
| T1 | Medium | A failing file or photo picker caused an unhandled rejection | Caught and reported |
| T2 | Low | API responses and caught errors were typed `any` | `unknown` by default, `errorMessage()` |
| T3 | Low | Confirmation dialogs were written three different ways; on web two of them did not ask | One helper |
| T4 | Low | Native projects were never compiled | Android and iOS build workflows |
| T5 | Low | Module names were only meaningful to Turkish readers | Renamed ([ADR 0002](../adr/0002-english-module-names-turkish-interface.md)) |

Checked and not a defect: reusing the order idempotency key after a price change
is safe, because the backend caches only successful orders.

## Still open

- Sign-out: `/oauth/revoke` revokes the refresh chain; the server session ends
  only if its cookie is sent. Needs a device check.
- Loyalty points cannot be spent in the app.
- Passkeys can be listed and removed, not registered.
