# API sözleşmeleri

Kaynak: sunucu deposu `backend/src/presentation/http/`. Burada yalnızca mobil istemcinin dayandığı kurallar yazılıdır; alan ayrıntısı için sunucu kodu esastır.

## Ortak

- Kök: `/api` (kimlik uçları `/oauth`).
- Hata gövdesi: `{ error, message, details? }`; OAuth uçlarında `{ error, error_description }`.
- Kodlar: 400 doğrulama, 401, 403, 404, 409, 503; 500 yanıtında `requestId`.
- Sayfalama: `page`, `pageSize` → `{ items, total, page, pages }`.
- Hız sınırı (15 dk): başarısız giriş 10, jeton 120, ödeme 30, takip 30, destek 10.

## Kimlik

| Uç | Not |
|---|---|
| `GET /oauth/authorize` | `Accept: application/json` ile `{ redirectTo }` |
| `POST /oauth/token` | form gövdesi; `donanex-mobil` için yenileme jetonu gövdede döner |
| `POST /oauth/revoke` | yenileme zincirini iptal eder |
| `POST /api/auth/sign-in`, `/verify`, `/resend`, `/register`, `/sign-out` | |

Süreler: erişim 15 dk, yenileme 14 gün, yetkilendirme kodu 2 dk. Kullanılmış yenileme jetonu yeniden gelirse sunucu zinciri kapatır.

## Alışveriş

| Uç | Not |
|---|---|
| `GET /api/products`, `/categories`, `/storefront/stores/:slug`, `/brands/:slug` | |
| `GET/POST/PUT/DELETE /api/cart…` | yanıt güncel sepettir |
| `POST /api/orders` | `Idempotency-Key` (16–100 karakter), `expectedTotalCents`, `couponCode`; fiyat farkında `details.reason = "price_changed"` |
| `POST /api/orders/:id/payment`, `/checkout-form` | misafir için `trackingCode` |
| `GET /api/me/orders`, `/me/orders/:id` | kimlik UUID ya da sipariş numarası |

## Sağlık

`GET /api/health` → `{ status: "ok", service: "donanex-api" }`. Sunucu adresi ekranı `service` değerini denetler.
