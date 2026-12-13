# Roadmap

No dates are promised. A milestone is complete only when all of its exit criteria
are met.

Legend: ✅ complete · ◐ in progress · ⏳ not started · ⛔ blocked

## M1. Audited code base ✅

Objective: known security and correctness defects fixed.

- Exit criteria: fixes merged; type check, lint, tests and CI green.
- Met by [pull request #40](https://github.com/toygarkeskin/Donanex-Mobil/pull/40).

## M2. Maintainable repository ✅

Objective: feature-based structure, English documentation, native build checks.

- Exit criteria: both native builds compile in CI; documentation links verified;
  review and merge of the pull request.
- Met by [pull request #42](https://github.com/toygarkeskin/Donanex-Mobil/pull/42).

## M3. Verified on devices ◐

Objective: the main flows work on a real iPhone and Android phone.

- Exit criteria: recorded results for sign-in, session restore, cart merge,
  checkout, payment return, camera and photo permissions on both platforms.
- Requirements: the owner's devices and a running backend.
- Done so far: opening, products and sign-in on an iPhone with Expo Go.

## M4. Screen and end-to-end tests ◐

- Exit criteria: component tests for sign-in and checkout; one end-to-end flow in CI.

## M5. Store readiness ⛔

- Blocked on: a permanent https backend, developer accounts and owner approval.
- Exit criteria: the [release checklist](release/release-checklist.md) is complete.

## Not planned yet

Push notifications, passkey registration in the app, paying with loyalty points,
tablet layout, dark theme.
