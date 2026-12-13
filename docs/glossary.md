# Glossary

The interface and part of the code are Turkish. This table helps when reading.

| Term | Meaning |
|---|---|
| Sepet | Cart |
| Sipariş | Order |
| Mağaza | Store (a seller) |
| İade | Return |
| Garanti | Warranty |
| Giriş / kayıt | Sign-in / sign-up |
| Kurtarma kodu | Recovery code |
| Destek talebi | Support ticket |
| `yukle` | load |
| `hazir` | ready |
| `kullanici` | user |
| `marka`, `murekkep` | brand, ink (colour names) |

| Concept | Meaning |
|---|---|
| Access token | Short-lived, kept in memory only |
| Refresh token | Rotates on every use, kept in Keychain / Keystore |
| PKCE | Proof that the app finishing sign-in is the one that started it |
| Guest cart id | Identifies a signed-out cart (`X-Sepet` header) |
| Idempotency key | Makes a repeated order request count once |
