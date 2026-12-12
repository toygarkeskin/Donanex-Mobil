# Değişiklik günlüğü

Biçim [Keep a Changelog](https://keepachangelog.com/tr/1.1.0/) düzenindedir.

## [Yayımlanmadı]

### Güvenlik
- Yenileme jetonu yalnızca onu veren sunucuya gönderiliyor. **Güncelleme sonrası bir kez yeniden giriş gerekir.**
- Sunucu adresi denetimi ve onayı; internette https zorunlu.
- API istemcisi yalnızca göreli yol kabul ediyor.

### Düzeltilenler
- Ağ hatası oturumu artık kapatmıyor; isteklerde zaman aşımı var.
- Sepet, sayfalama, QR onayı, ödeme dönüşü ve liste hata durumları.

### Eklenenler
- CI, iOS ve Android JavaScript paketlerini de derliyor.
- Birim testleri, CodeQL taraması, `eas.json`, `docs/` altında belgeler.
- Ana sayfada marka şeridi; marka sayfasında marka logosu.

### Değişenler
- Ana sayfa başlığındaki "onlarca mağaza" ifadesi "birden çok mağaza" oldu; ekran görüntüsü yenilendi.
- Görsel yenileme: web ile aynı tasarım dili; yeni ana sayfa başlığı ve iki sütunlu ürün ızgarası,
  yenilenen ürün kartı, Hesabım ekranında profil kartı ve üç kısayol.

## [0.1.0] - 2026-12-06

İlk işaretlenmiş sürüm.

### Eklenenler
- Ana sayfa (panel kaynaklı slider ve bilgi sayfaları), ürünler, mağazalar, markalar, sepet, ödeme ve
  sipariş takibi.
- Ürün sayfasında fotoğraflı yorumlar, "Şikayet et", mağaza yanıtı ve soru-cevap.
- Hesabım: siparişler (iptal, iade, garanti), adresler, bildirimler, güvenlik (açık oturumlar,
  iki adımlı doğrulama, QR ile giriş onayı), destek talepleri.
- Kişisel veri dökümü ("Verilerimi indir") ve hesap silme.
- OAuth 2.1 + PKCE girişi; yenileme jetonu güvenli depoda.
