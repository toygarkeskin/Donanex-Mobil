# Contributing

This is a portfolio project; fixes and suggestions are welcome. Issues and pull
requests may be written in English or Turkish. Documents are maintained in
English, with `README.tr.md` as the Turkish translation of `README.md`.

## Ways to contribute

| | What it involves |
|---|---|
| **Device testing** | Try the app on your phone and report what worked and what broke |
| **Code** | See the [roadmap](docs/roadmap.md) |
| **Design review** | Read the [documents](docs/README.md) and argue with them |
| **Documentation** | Clarity and accuracy; keep both READMEs in step |

## Before you start

Open an issue before a large change. Changes that need the server belong in
[toygarkeskin/Donanex](https://github.com/toygarkeskin/Donanex).

## Set up

See [getting started](docs/development/getting-started.md).

## The rules that are not negotiable

- Never commit passwords, keys, `.env` files or real personal data.
- The server decides price, stock, permissions and payment state.
- The refresh token goes only to the server that issued it.
- Route file names under `src/app/` are public paths; do not rename them lightly.
- Module names and exports are English; text shown to users is Turkish.
- Add packages with `npx expo install`. Do not edit `ios/` or `android/` by hand.
- Do not delete or weaken a test to make a change pass.
- Change `README.tr.md` together with `README.md`.

## Pull requests

Branches move `test` → `uat` → `main`. Branch from `main`, keep the change focused and run:

```bash
npx tsc --noEmit
npx expo lint
npm test -- --ci
npx expo-doctor
node scripts/check-docs.mjs
```

CI also bundles both platforms and compiles the native Android and iOS projects.
In the description say what changed, why, how you tested it and what you did not
verify.

## Commit messages

[Conventional Commits](https://www.conventionalcommits.org/):
`feat(cart): …`, `fix(auth): …`, `docs: …`, `test: …`, `ci(android): …`,
`refactor: …`.

## Conduct and security

Follow the [code of conduct](CODE_OF_CONDUCT.md). Report vulnerabilities as
described in [SECURITY.md](SECURITY.md), not in an issue.

## License

Contributions are accepted under the [MIT license](LICENSE).
