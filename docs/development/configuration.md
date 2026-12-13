# Configuration

## Environment variables

| Variable | Type | Default | Description |
|---|---|---|---|
| `EXPO_PUBLIC_API_URL` | URL | none | Server address compiled into the app. Required for a standalone build; use https. Not secret |

Do not commit `.env` files. Local overrides belong in `.env*.local`, which git
ignores.

## Files

| File | Contents |
|---|---|
| `app.json` | Name, identifiers, scheme, icons, splash, permissions, config plugins |
| `eas.json` | EAS build profiles `preview` and `production` |
| `package.json` | Dependencies, scripts, Jest configuration |
| `tsconfig.json` | Strict TypeScript and the `@/` alias |
| `eslint.config.js` | Expo ESLint configuration |

## In-app setting

The server address can be changed on **Hesabım → Sunucu adresi**. It takes
precedence over `EXPO_PUBLIC_API_URL`; see
[server trust](../security/server-trust.md).
