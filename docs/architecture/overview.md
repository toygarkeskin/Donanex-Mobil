# Architecture overview

```mermaid
flowchart TD
  screens["Screens (src/app, Expo Router)"]
  features["Features (src/features): auth, cart, catalog, orders, support, account"]
  shared["Shared UI, hooks, theme, content"]
  lib["Infrastructure (src/lib): HTTP client, server address, storage, formatting"]
  api["Donanex API"]
  screens --> features
  screens --> shared
  features --> shared
  features --> lib
  shared --> lib
  lib --> api
```

## Rules

- `src/app/` contains screens and navigators only; file names are public routes.
- The server decides price, stock, permissions and payment state. The client
  displays and confirms them.
- Logic with rules worth testing lives in modules without React, for example
  `features/auth/token-refresh.ts` and `lib/serial-queue.ts`.
- State is React Context: session, cart, favourites and toast messages.

## Start-up order

The saved server address and guest cart id are read first, then the providers
mount: toast → session → cart → favourites → navigation.

## Why it is shaped this way

See the [decision records](../adr/README.md). The file layout is described in
[project-structure.md](project-structure.md).
