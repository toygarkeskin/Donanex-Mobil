# API contracts

What the mobile client relies on. The backend
([toygarkeskin/Donanex](https://github.com/toygarkeskin/Donanex), directory
`backend/src/presentation/http/`) is authoritative; this page does not restate
field definitions.

Every path below was matched against a route declaration in backend commit
`a853aa1`. Matching a route proves it exists, not that each response field was
exercised.

## Common rules

- REST paths are under `/api`; OAuth paths are under `/oauth`.
- Errors: `{ error, message, details? }`; OAuth errors: `{ error, error_description }`.
- Paged responses: `{ items, total, page, pages }`.
- Prices, stock, discounts, totals and payment state are decided by the server.

## Identity

| Method and path | Used for |
|---|---|
| `GET /oauth/authorize` | Start of the PKCE flow (`Accept: application/json` returns `{ redirectTo }`) |
| `POST /oauth/token` | Code exchange and refresh (form body) |
| `POST /oauth/revoke` | Revoke the refresh chain |
| `POST /api/auth/register`, `/sign-in`, `/sign-in/verify`, `/sign-in/resend`, `/sign-out`, `/password/forgot` | Account entry |

Lifetimes in the backend's `authPolicy.ts`: access token 15 minutes, refresh
token 14 days, authorization code 2 minutes, e-mailed sign-in code 10 minutes,
guest cart 30 days. A rotated refresh token presented again revokes the chain.

## Catalogue

| Method and path |
|---|
| `GET /api/products`, `/products/:storeSlug/:productSlug` |
| `GET /api/categories`, `/brands`, `/brands/:slug`, `/banners`, `/pages/:slug`, `/oneriler` |
| `GET /api/site-settings/newyear` (`data` is `null` when off; an older server answers `400`) |
| `GET /api/storefront/stores`, `/storefront/stores/:slug` |
| `GET`, `POST /api/urunler/:productId/yorumlar`, `/sorular`; `GET …/yorum-hakki` |
| `POST /api/urunler/:productId/yorumlar/:reviewId/fotograflar`, `/rapor` |

## Cart, checkout and orders

| Method and path | Notes |
|---|---|
| `GET /api/cart`, `/cart/coupon`; `POST /cart/items`; `PUT`, `DELETE /cart/items/:productId` | Every cart write returns the current cart. Guests are identified by the `X-Sepet` header |
| `POST /api/orders` | `Idempotency-Key` (16–100 characters), `expectedTotalCents`, `couponCode` |
| `GET /api/payments/methods` | Which payment mode the server runs |
| `POST /api/orders/:orderId/payment`, `/checkout-form` | Guests pass `trackingCode` |
| `POST /api/orders/track` | Order lookup without an account |

A successful order response is cached under the idempotency key for 15 minutes
and returned again for a repeated request. A rejected attempt (for example
`details.reason = "price_changed"` or `"coupon_invalid"`) creates no order, so
the client may confirm and resend with the same key.

## Account (`/api/me`, authenticated)

| Area | Paths |
|---|---|
| Profile and security | `/me`, `/profile`, `/password`, `/email/verification`, `/security`, `/sessions/:sessionId`, `/sessions/revoke-others`, `/trusted-devices`, `/recovery-codes`, `/totp/setup`, `/totp/confirm`, `/totp/disable`, `/passkeys`, `/passkeys/:passkeyId`, `/qr/inspect`, `/qr/approve` |
| Shopping | `/addresses`, `/favorites`, `/loyalty`, `/orders`, `/orders/:orderId`, `/orders/:orderId/cancel`, `/returns`, `/warranty-claims` |
| Messages | `/notifications` (and `/read`, `/read-all`, `/unread-count`), `/notification-preferences`, `/tickets`, `/tickets/:ticketId`, `/tickets/:ticketId/ekler` |
| Data rights and stores | `/data-export`, `/delete-account`, `/store-application` |

Guest support requests use `POST /api/support/tickets`.

## Health

`GET /api/health` returns `{ status: "ok", service: "donanex-api" }`. The server
address screen only accepts a server whose `service` is `donanex-api`.
