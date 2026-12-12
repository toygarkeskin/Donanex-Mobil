# Mobil güvenlik

Açık bildirme yolu için: [SECURITY.md](../../SECURITY.md). Akışlar: [kimlik doğrulama](AUTHENTICATION-FLOW.md), [derin bağlantılar](DEEP-LINK-SECURITY.md).

## Veri saklama

| Veri | Yer |
|---|---|
| Yenileme jetonu | Keychain / Keystore (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`) |
| Erişim jetonu | Yalnızca bellek |
| Misafir sepet kimliği, sunucu adresi | AsyncStorage (gizli değil) |
| Parola, kart bilgisi | Saklanmaz |
| Veri dökümü | Önbellek; çıkışta ve sonraki açılışta silinir |
| Korumalı ek görselleri | Yalnızca bellek önbelleği |

Web önizlemesinde jeton `localStorage`'a düşer; web derlemesi yalnızca geliştirme içindir.

## Ağ

- Jeton yalnızca seçili sunucuya gider; mutlak adresli istek reddedilir.
- İnternette `http` kullanıcı girişi reddedilir.
- Sertifika sabitleme **yok**.
- `expo config --type introspect` çıktısında iOS için `NSAllowsArbitraryLoads: true` görünüyor. Uygulama internette `http` adresini kendisi reddediyor; yine de App Store gönderiminden önce gerçek derlemenin Info.plist'i incelenmeli.

## İzinler

| İzin | Neden |
|---|---|
| Kamera | QR ile giriş onayı |
| Fotoğraflar | Yoruma fotoğraf ekleme |
| Mikrofon, Face ID | İstenmez |

Android manifestinde Expo şablonundan gelen `SYSTEM_ALERT_WINDOW` ve eski sürümler için depolama izinleri görünür; sürüm derlemesinin birleşik manifesti henüz denetlenmedi.

## Bilerek yapılmayanlar

Root/jailbreak tespiti, ekran görüntüsü engeli ve biyometrik kilit yok: bu uygulamanın tehdit modeli bunları gerektirmiyor.

## Kalan riskler

- Kullanıcı kötü niyetli bir `https` sunucu adresini onaylarsa parolasını ona gönderir; onay penceresi uyarır ama engellemez.
- Çıkışta sunucu oturumunun kapanması çerezin gönderilmesine bağlı (bkz. [ilk bulgular](../audit/INITIAL-FINDINGS.md#açık-kalanlar)).
- Cihaz üzerinde sızma testi yapılmadı.
