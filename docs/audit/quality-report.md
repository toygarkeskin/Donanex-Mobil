# Quality report

State of the repository after the restructure. "Verified" means a command or a
workflow was run and passed; it does not mean the feature was tried on a device.
Numbers are in [test results](test-results.md).

## What changed

| Area | Change |
|---|---|
| Source | Grouped by feature (`src/features/`), shared code in `lib/`, `components/`, `hooks/`, `theme/`; exported identifiers in English. Route files are unchanged |
| Defects | Unhandled picker failures, `any`-typed API responses, three different confirmation dialogs |
| Tests | Moved to `__tests__/unit/` and `__tests__/integration/`; new tests for after-sale rules, attachments, data export, server switching, cart, paginated list and checkout |
| Documentation | English throughout, with a complete Turkish README; ADRs, roadmap, security and release documents; links checked in CI |
| Automation | Android and iOS native build workflows, dependency review, actions pinned to commit SHAs, English issue and pull request templates |

## Reference compliance

One row per practice in the [reference analysis](reference-analysis.md).

| Reference convention | Target file | Actual change | Verification |
|---|---|---|---|
| "What works today" table | `README.md` | Verification matrix | Compared with [feature verification](feature-verification.md) |
| Documentation index | `docs/README.md` | Index by area | Link check |
| Link checking script | `scripts/check-docs.mjs` | Case-sensitive link and anchor check | Runs in CI |
| ADR template and index | `docs/adr/` | Template, index, four records | Link check |
| Roadmap with exit criteria | `docs/roadmap.md` | Five milestones, no dates | Link check |
| Pull request template with "not done" | `.github/PULL_REQUEST_TEMPLATE.md` | English template | Read in review |
| `.gitattributes` | `.gitattributes` | LF endings, binaries marked | In the tree |
| Contributing guide | `CONTRIBUTING.md` | Rewritten | Link check |
| CI as the definition of green | `.github/workflows/` | Type check, lint, test, doctor, versions, bundle, docs | Workflow runs |
| GPL-3.0 licence | `LICENSE` | Rejected: licence unchanged, the owner's choice | — |
| Centred README header | `README.md` | Adopted | Read in review |
| Full Turkish README | `README.tr.md` | Added and linked | Link check |
| Honest support table | `README.md`, `docs/quality/device-compatibility.md` | Adopted | Matches CI results |
| Protocol reference | `docs/api/api-contracts.md` | API contract document | Paths matched against backend `a853aa1` |
| Configuration table | `docs/development/configuration.md` | Adopted | Compared with `src/lib/server.ts` and `app.json` |
| Troubleshooting | `docs/development/troubleshooting.md` | Adopted | Read in review |
| README per package | — | Rejected: one app | — |
| Commented source tree | `README.md`, `docs/architecture/project-structure.md` | Adopted | Compared with the tree |
| Badges | `README.md` | Only workflow- or file-backed badges | Each points to a file here |
| Task-based usage | `README.md` | Running against a backend | Read in review |
| Screenshot captions with limits | `README.md` | Caption says the image predates the current home screen | Read in review |
| Separate publishing guide | `docs/release/` | Five release documents | Link check |
| Markdown lint workflow | CI | Partly: links checked, style linting rejected to avoid a dependency | Runs in CI |
| Architecture diagram | `docs/architecture/overview.md` | Mermaid diagram | Rendered by GitHub |
| Prerequisites before run steps | `README.md`, `docs/development/getting-started.md` | Adopted | Read in review |
| Layered folders | `src/` | Partly: grouped by feature | Type check, tests, native builds |

## Known weaknesses

- Sign-up, catalogue listing, orders and support screens have no screen test;
  there is no end-to-end test.
- On a physical device only opening, product loading and sign-in were verified
  (iPhone, Expo Go); Android was not tried.
- Some internal names (hook members, component props, storage keys) are still
  Turkish. Storage keys must stay, or signed-in users lose their session.
- The home screenshot is a web preview of an older layout.
- Jest tooling pulls in `glob` and `minimatch` versions with moderate
  advisories. They are development dependencies and are not in the app bundle.
