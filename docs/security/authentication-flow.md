# Authentication flow

OAuth 2.1 authorization code with PKCE, public client `donanex-mobil`. No browser
is opened: the password and the code are typed into app screens and sent straight
to the server.

```mermaid
sequenceDiagram
  participant App
  participant Server
  App->>Server: GET /oauth/authorize (code_challenge, state, prompt=login)
  Server-->>App: redirectTo?auth=…
  App->>Server: POST /api/auth/sign-in (e-mail, password)
  Server-->>App: challengeId (a code is e-mailed)
  App->>Server: POST /api/auth/sign-in/verify (code)
  Server-->>App: donanexmobil://giris?code&state
  App->>Server: POST /oauth/token (code, code_verifier)
  Server-->>App: access_token, refresh_token
```

- `code_verifier` is 48 random bytes and `state` 16, both from `expo-crypto`; a
  response with a different `state` is rejected.
- The redirect URI is read from the response body as text. It is never opened.

## Refresh (`src/features/auth/token-refresh.ts`)

| Event | Behaviour |
|---|---|
| App start | The stored token is sent only to the server that issued it |
| Several `401`s at once | One refresh; the others wait for its result |
| `400`, `401`, `403` | Token deleted, sign-in required |
| Network error, timeout, `429`, `5xx` | Token kept; retried when the app returns to the foreground |
| Sign-out | Waits for a running refresh, calls `sign-out` and `revoke`, deletes local records |

Known limit: if the server rotates the token and the response is lost on the way,
the app holds a spent token. The next attempt revokes the chain and the user signs
in again. This is the intended effect of the server's reuse protection.
