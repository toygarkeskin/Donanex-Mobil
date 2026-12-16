# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Security
- A token refresh that overlaps a server address change no longer stores or sends the token for the new address.
- Signing out no longer leaves the previous cart on screen when reloading fails; exported data is also removed when the server ends the session.
- The refresh token is sent only to the server that issued it. **One new sign-in is needed after updating.**
- Server address validation and confirmation; https required on the internet.
- The API client accepts relative paths only.

### Added
- Server error messages include the request number, so a report can be matched to the server log.
- CI keeps a test coverage report for 30 days.
- Screen tests for orders, returns, warranty claims, addresses, support, store application and registration.
- Feature, interface and glossary documents; new README layout and screenshots; design review issue template.
- Native Android (debug APK) and iOS Simulator builds in CI; dependency review.
- JavaScript bundle export for both platforms in CI, unit tests, CodeQL, `eas.json`.
- English documentation with a Turkish README, decision records, roadmap.
- Brand strip on the home screen; brand logo on the brand page.

### Changed
- Source reorganised into feature folders with English module and export names; route paths are unchanged.
- Visual refresh matching the website design language.

### Fixed
- A network error no longer ends the session; requests time out.
- Cart, pagination, QR approval, return from payment and list error states.
- Attachment and photo pickers no longer fail silently; address deletion, order cancellation and sign-out ask for confirmation on web too.
- Brand initials split the name on spaces, not on the letter "s".
- The favourites screen shows favourites added elsewhere and recovers from a failed first load.
- A support notification opens the ticket list.

## [0.1.0] - 2026-12-06

First tagged version: storefront, cart, checkout and order tracking; reviews and
questions; account area with orders, returns, warranty, addresses, notifications,
security and support; personal data export and account deletion; OAuth 2.1 + PKCE
sign-in with the refresh token in secure storage.
