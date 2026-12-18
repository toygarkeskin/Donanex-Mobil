# Repository inventory

State on the transformation branch, based on `master` at `1da4693`.

## Technology

| Area | Used |
|---|---|
| Framework | Expo SDK 58, React Native 0.88, React 19.3 |
| Language | TypeScript 6, `strict` |
| Routing | Expo Router (`src/app/`) |
| State | React Context: session, cart, favourites, toast |
| Storage | `expo-secure-store` (refresh token), AsyncStorage (server address, guest cart id) |
| Network | One client, `src/lib/api.ts` (`fetch`) |
| Backend | Separate repository [toygarkeskin/Donanex](https://github.com/toygarkeskin/Donanex) |

## Layout

See [project structure](../architecture/project-structure.md).

## Automation

| Workflow | Does |
|---|---|
| `ci.yml` | Type check, lint, documentation links, tests, expo-doctor, version check, JavaScript bundles |
| `android-build.yml` | Native debug APK |
| `ios-build.yml` | Native iOS Simulator app |
| `codeql.yml` | CodeQL analysis |
| `dependency-review.yml` | Blocks pull requests that add vulnerable dependencies |

Dependabot version-update pull requests are switched off so that only the `test`, `uat` and `main` branches exist; packages and the commit-pinned actions are updated by hand. Security alerts and security updates stay on.

## Configuration

- `app.json`: identifier `com.donanex.mobil`, scheme `donanexmobil`, portrait, light theme.
- No `ios/` or `android/` directory (generated on demand).
