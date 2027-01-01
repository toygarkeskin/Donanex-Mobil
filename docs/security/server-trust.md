# Server trust

A store build talks only to the server it was built for: the setting is hidden, a
link to it opens the account screen, and a previously saved address is ignored
(`canChangeServer` in `src/lib/server.ts`).

In development and `preview` builds the user can point the app at another Donanex
server, which is needed to run it against a computer on the local network or through a tunnel. That server receives
the password, so the choice is guarded:

1. The address may contain only scheme, host and port. Credentials, paths and
   query strings are rejected (`src/lib/server-url.ts`).
2. Plain `http` is accepted only for local hosts.
3. The address must answer `/api/health` as `donanex-api`.
4. A confirmation states that the password will be sent there.
5. Changing servers signs out and clears the guest cart first.
6. A stored refresh token is bound to the origin that issued it and is never sent
   to a different one.

The health check identifies a Donanex server; it does **not** prove the server is
honest. A user who accepts a malicious `https` address gives it their password.

Payment pages opened from the server are checked before they are opened
(`isSafePaymentUrl`).
