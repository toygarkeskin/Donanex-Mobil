# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- Read-only browser demo: the app in a phone frame, with an example customer that needs no password. Changes are refused in the app, at the demo's proxy and by the server. Device builds are unaffected.
- New Year look: when it is switched on in the web panel, the app adds a greeting, falling snow, a string of lights, a hat on the logo and snow on the tab bar. It ends when the panel switches it off or its last day passes; otherwise the app looks as before.

- Authenticator app (TOTP): the sign-in code can come from an app such as Google Authenticator instead of an e-mail. It is switched on and off in the settings and appears only when the server supports it.
- Loyalty points can be spent at checkout, up to the limit the server sets. They cannot be used while card payment is on, as on the website.

### Security
- Review photos are sent as a redrawn JPEG without the date, phone model and location that the original file carries.
- A crafted link can no longer steer a request to another address of the server.
- An EAS build stops when the browser demo is switched on, and git ignores every `.env` file except `.env.example`.
- The server address can no longer be changed in store builds, also not from a link; an address saved by an earlier test build is ignored.
- An EAS build stops when no https server address is set, instead of producing an app that cannot reach a server.
- Build and test tools use patched `plist` and `parse5` versions. Neither is part of the app.

### Fixed
- iPhone photos (HEIC) can be added to a review.
- When stock falls below the quantity in the cart, lowering the quantity goes straight to what is left instead of failing.
- The account deletion text can be typed on a keyboard without Turkish letters.
- Store builds no longer offer to change the server address when the home screen cannot be loaded.
- Settings opened directly no longer say that a sign-in is needed for the notification choices.
- The information pages describe cancelling, returns, warranty claims and the stored sign-in as the app does them.
- Security, address and checkout screens show an error with a retry button when loading fails, instead of loading forever or claiming the list is empty.
- Choosing the same category on the home screen again applies it in the product list.
- The unread notification count is refreshed when returning to the home screen.
- A new sign-in starts with the e-mailed code even if the previous attempt used a recovery code.
- Editing a review says that the new text replaces the old one, and fills in the old text when the server sends it.
- Notifications, points and stores show an error with a retry button when loading fails.
- A failed refresh keeps the loaded home screen; late answers of an earlier variant or store search are ignored.
- A cancelled order is no longer shown as a failed payment.
- Banner links to the product list apply their search, store, brand, price, stock and sort filters; each one can be removed on the screen. A link from the home screen replaces the previous search and filters, as on the website.
- Pages added in the web panel open in the app, with a retry button when loading fails.
- Settings, security, store application and order list notifications open their screen.
- A paid order can be cancelled while a package has not been shipped, as on the website.
- Notifications about several favourites and about a suspended store open their screen.
- Order details show the coupon and points discounts, and the refund shown in a return request is an estimate that takes the coupon into account.
- After a failed payment the app no longer sends the customer back to a cart that is already empty.
- Favourites show an error with a retry button when loading fails, and two more security events have a readable name.
- The store list loads every page instead of stopping after the first 50 stores.
- A finished cancellation is no longer reported as failed when the order cannot be read again.
- The order list shows the new status after returning from an order that was cancelled or paid.
- Older notifications load while scrolling instead of only the last 15.
- Small buttons, quantity controls, category chips and rating stars have a touch area of at least 44 points.
- The payment information page also describes card payment, and the account screen shows the real app version.
- Notification preferences cannot be changed while they are being saved, so no change is lost.

## [1.0.0] - 2026-12-19

The tag now matches the version in `app.json` and `package.json`. Source code only:
no installable package and no store build.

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
- New blue design on every screen: floating round tab bar with frosted glass on iOS, scroll animations, and a buy bar that appears after scrolling a product. Product cards no longer add to the cart directly.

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
