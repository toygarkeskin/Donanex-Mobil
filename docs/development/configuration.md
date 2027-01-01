# Configuration

## Environment variables

| Variable | Type | Default | Description |
|---|---|---|---|
| `EXPO_PUBLIC_API_URL` | URL | none | Server address compiled into the app. Required for a standalone build; use https. An EAS build stops without it. Not secret |
| `EXPO_PUBLIC_ALLOW_SERVER_CHANGE` | `1` or empty | empty | Lets a release build change the server address in the app. Set only in the `preview` profile; never for a store build |
| `EXPO_PUBLIC_DEMO` | `1` or empty | empty | Builds the read-only browser demo. Set by `demo/derle.mjs`. An EAS build stops when it is set |

Do not commit `.env` files; git ignores all of them except `.env.example`. Local
overrides belong in `.env*.local`.

## Files

| File | Contents |
|---|---|
| `app.json` | Name, identifiers, scheme, icons, splash, permissions, config plugins |
| `app.config.ts` | Checks the server address and refuses the demo flag on EAS; the settings stay in `app.json` |
| `eas.json` | EAS build profiles `preview` and `production` |
| `package.json` | Dependencies, scripts, Jest configuration |
| `tsconfig.json` | Strict TypeScript and the `@/` alias |
| `eslint.config.js` | Expo ESLint configuration |

## In-app setting

The server address can be changed on **Hesabım → Sunucu adresi** in development
and `preview` builds; a store build hides the screen and ignores a saved address. It takes
precedence over `EXPO_PUBLIC_API_URL`; see
[server trust](../security/server-trust.md).
