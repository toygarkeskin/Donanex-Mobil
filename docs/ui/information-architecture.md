# Information architecture

Four tabs, with everything else pushed on top of them. Each route is a file in
`src/app/`; the file name is the public path, also reachable through
`donanexmobil://`.

```mermaid
flowchart TD
  tabs["Tabs"] --> home["Home /"]
  tabs --> products["Products /urunler"]
  tabs --> cart["Cart /sepet"]
  tabs --> account["Account /hesap"]
  home --> product["Product /urun/store/product"]
  products --> product
  cart --> checkout["Checkout /odeme"] --> pay["Payment /odeme/id"]
  account --> orders["Orders /siparisler"]
  account --> settings["Settings, security, addresses"]
```

| Area | Routes |
|---|---|
| Browsing | `/`, `/urunler`, `/urun/[magaza]/[urun]`, `/magazalar`, `/magaza/[slug]`, `/marka/[slug]` |
| Buying | `/sepet`, `/odeme`, `/odeme/[siparis]`, `/siparis-takip` |
| Sign-in | `/giris`, `/kayit`, `/parola-unuttum`, `/qr-onay` |
| Account | `/hesap`, `/ayarlar`, `/guvenlik`, `/adresler`, `/favoriler`, `/puanlar`, `/bildirimler` |
| After the sale | `/siparisler`, `/siparisler/[no]`, `/iade-talebi`, `/garanti-talebi`, `/destek`, `/talepler`, `/talepler/[id]` |
| Other | `/bilgi`, `/bilgi/[anahtar]`, `/sunucu`, `/magaza-basvurusu` |

Sign-in and sign-up open as modals. The payment screen hides the back button, so
an order is not placed twice by going back. Deep link rules are in
[deep link security](../security/deep-link-security.md).
