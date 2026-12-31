# Project structure

```text
__tests__/
  unit/            rules tested without React or a network
  integration/     the HTTP client with a mocked fetch and storage
assets/            app icons and splash image
docs/              documentation (start at docs/README.md)
scripts/           repository checks (documentation links)
src/
  app/             routes; (sekmeler) is the tab bar
  components/      shared UI: buttons and fields, toast, scroll reveal
  content/         static information pages
  features/
    account/       data export, notification preferences
    auth/          OAuth + PKCE, token storage and refresh, session, passkeys
    cart/          cart state
    catalog/       product card, reviews, questions, favourites, home slider
    new-year/      New Year setting and decorations
    orders/        order view, one-time tracking code
    support/       ticket attachments
  hooks/           paginated list
  lib/             HTTP client, server address, storage, formatting, helpers
  theme/           colours, spacing, radius
```

## Naming

- File and folder names outside `src/app/` are English, lowercase, kebab-case.
- Route file names stay as they are (`siparisler`, `urun/[magaza]/[urun]`),
  because they are the app's public paths and deep links.
- Exported identifiers are English. Local variables, comments and every string
  shown to the user are Turkish. See
  [ADR 0002](../adr/0002-english-module-names-turkish-interface.md).

Imports use the `@/` alias for `src/`.
