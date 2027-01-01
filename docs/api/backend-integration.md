# Backend integration

The app has no backend of its own. It uses the same API as the Donanex website.
The backend lives in [toygarkeskin/Donanex](https://github.com/toygarkeskin/Donanex);
this repository never changes it. The paths the app depends on are listed in
[api-contracts.md](api-contracts.md).

## Which server the app talks to

In order of precedence (`src/lib/server.ts`):

1. The address saved on the **Hesabım → Sunucu adresi** screen (not in store builds).
2. `EXPO_PUBLIC_API_URL` (required for a standalone build).
3. In the web preview, the page's own origin.
4. In Expo Go, the development computer on port 8090; otherwise `localhost:8090`.

An address typed by the user may contain only a scheme, host and port. Plain
`http` is accepted only for local network hosts. `EXPO_PUBLIC_API_URL` is the
responsibility of whoever builds the app and is not checked this way. Values
starting with `EXPO_PUBLIC_` are compiled into the app, so they must not be secret.

## Environments

| Environment | Address |
|---|---|
| Local | Backend repository: `docker compose up -d`, then `http://<computer>:8090` |
| Temporary remote access | Backend repository: `node scripts/tunel.js` (https) |
| Production | No production server exists |

## Client behaviour

- Requests time out after 20 seconds, uploads after 90.
- Only a `401` is retried, once, after a single shared token refresh.
- Order creation carries an `Idempotency-Key`.
- Only relative paths are accepted, so a token cannot be sent to another host.
