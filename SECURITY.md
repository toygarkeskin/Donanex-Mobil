# Security policy

## Reporting a vulnerability

**Do not open a public issue.** Use GitHub's private channel:
**Security → Report a vulnerability**
([direct link](https://github.com/toygarkeskin/Donanex-Mobil/security/advisories/new)).

Include the affected screen or file, steps to reproduce, and what you expected
and saw. A reply within a few days is the aim. This is a portfolio project; there
is no bug bounty.

## Scope

- In scope: the code in this repository (screens, API client, session and token
  handling, build workflows).
- The server side is a separate repository:
  [toygarkeskin/Donanex](https://github.com/toygarkeskin/Donanex/security/policy).
- Out of scope: misconfiguration of your own installation; vulnerabilities of
  dependencies, which Dependabot and dependency review track.

## Supported versions

Only the latest `master` is supported.

## Design

[Mobile security](docs/security/mobile-security.md) and
[threat model](docs/security/threat-model.md).
