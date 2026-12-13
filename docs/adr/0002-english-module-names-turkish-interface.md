# 0002. English module names, Turkish interface and local code

- Status: Accepted
- Date: 2026-12-13

## Context

The code base was written in Turkish. Readers who do not speak Turkish could not
tell what a module does from its name. The interface is Turkish, and route file
names are the app's public paths.

## Options considered

- Keep everything Turkish: no churn, hard to review.
- Translate every identifier and comment: a very large change with a real risk of
  altering behaviour and little benefit.
- Translate file names and exported identifiers only.

## Decision

Files outside `src/app/` and exported identifiers are English. Route file names,
deep link paths, user-facing text, local variables and comments stay Turkish.
Members of objects returned by providers (for example `cikis`, `ekle`) are not
renamed. Documentation is English, with a Turkish `README.tr.md`.

## Consequences

- The structure is readable without Turkish; function bodies still need it.
- Two languages appear in the same file.

## Verification

`npx tsc --noEmit`, `npm test -- --ci`; `src/app/` file names are unchanged.
