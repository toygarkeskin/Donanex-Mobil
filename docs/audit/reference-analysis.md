# Reference analysis

How two public GitHub profiles organise and document their projects, and which
of those practices Donanex-Mobil adopts. Only files that were actually read are
listed. No code, text or branding was copied.

- <https://github.com/bbesli> (Remoter, Synapse-for-Linux, Tenlixor-SDK)
- <https://github.com/abdullahkaragoz> (abdullahkaragoz.dev, multi-explorer, eShop, NLayerApp)

## Limitations of this analysis

- `abdullahkaragoz/NLayerApp` has no README; only its file layout could be seen.
- Repositories were read from their default branches. Nothing was built or run,
  so statements about what those projects do are their authors' own.

## Observed practices and decisions

| Reference | Observed practice | Source file | Donanex-Mobil target | Planned action |
|---|---|---|---|---|
| bbesli/Remoter | A "what works today" table that separates working from not yet built | `README.md` | `README.md` | Adopt: verification matrix |
| bbesli/Remoter | Documentation index with a reading order and a map per area, stating that the documents are not a feature list | `docs/README.md` | `docs/README.md` | Adopt |
| bbesli/Remoter | A script that checks documentation links | `docs/README.md`, `CONTRIBUTING.md` | `scripts/check-docs.mjs`, CI | Adopt |
| bbesli/Remoter | ADR template (status, context, options, decision, consequences) and an index table; accepted records are superseded, not rewritten | `docs/architecture/decisions/0000-template.md`, `docs/architecture/decisions/README.md` | `docs/adr/` | Adopt |
| bbesli/Remoter | Roadmap with exit criteria per milestone and no invented dates | `docs/roadmap.md` linked from `README.md` | `docs/roadmap.md` | Adopt |
| bbesli/Remoter | Pull request template with a "what I did not do" section | `.github/pull_request_template.md` | `.github/PULL_REQUEST_TEMPLATE.md` | Adopt |
| bbesli/Remoter | `.gitattributes` normalising line endings, binaries marked, rationale in comments | `.gitattributes` | `.gitattributes` | Adopt |
| bbesli/Remoter | Contributing guide with status, setup, non-negotiable rules, commit convention, review and translation | `CONTRIBUTING.md` | `CONTRIBUTING.md` | Adopt, sized to this project |
| bbesli/Remoter | CI and documentation checks as the definition of "green" | `.github/workflows/ci.yml` | `.github/workflows/` | Adopt |
| bbesli/Remoter | GPL-3.0 licence | `README.md` | `LICENSE` | Reject: the licence is the owner's choice and is not changed |
| bbesli/Synapse-for-Linux | Centred header with icon, tagline and quick links | `README.md` | `README.md` | Adopt |
| bbesli/Synapse-for-Linux | A full Turkish README linked from the English one | `README.tr.md` | `README.tr.md` | Adopt |
| bbesli/Synapse-for-Linux | Support table with an honest status per target | `README.md` | `README.md`, `docs/quality/device-compatibility.md` | Adopt |
| bbesli/Synapse-for-Linux | Protocol reference document | `docs/PROTOCOL.md` | `docs/api/api-contracts.md` | Adopt as the API contract document |
| bbesli/Tenlixor-SDK | Configuration table with type, default and description | `sdk/typescript/README.md` | `docs/development/configuration.md` | Adopt |
| bbesli/Tenlixor-SDK | Troubleshooting section | `sdk/typescript/README.md` | `docs/development/troubleshooting.md` | Adopt |
| bbesli/Tenlixor-SDK | One README per published package | `sdk/*/README.md` | none | Reject: this repository ships a single app |
| abdullahkaragoz/abdullahkaragoz.dev | Source tree with a comment per entry | `README.md` | `README.md`, `docs/architecture/project-structure.md` | Adopt |
| abdullahkaragoz/abdullahkaragoz.dev | Badges at the top of the README | `README.md` | `README.md` | Adopt, only badges backed by a workflow or a file in this repository |
| abdullahkaragoz/multi-explorer | Task-based usage instructions | `README.md` | `README.md` | Adopt for running the app against a backend |
| abdullahkaragoz/multi-explorer | Screenshot captions that say what a picture does and does not show | `README.md` | `README.md` | Adopt |
| abdullahkaragoz/multi-explorer | Separate publishing guide | `PUBLISHING.md` | `docs/release/` | Adopt |
| abdullahkaragoz/eShop | Markdown lint workflow with read-only permissions | `.github/workflows/markdownlint.yml`, `.markdownlint.json` | CI | Partly: links are checked; style linting is rejected to avoid a new dependency |
| abdullahkaragoz/eShop | Architecture diagram near the top of the README | `README.md` | `docs/architecture/overview.md` | Adopt as Mermaid, which GitHub renders from text |
| abdullahkaragoz/eShop | Prerequisites listed before the run instructions | `README.md` | `README.md`, `docs/development/getting-started.md` | Adopt |
| abdullahkaragoz/NLayerApp | Layered projects in separate folders | repository layout | `src/` | Partly: group by feature; a layered multi-project split does not fit an Expo Router app |

The final compliance table, with verification per row, is in
[quality-report.md](quality-report.md).
