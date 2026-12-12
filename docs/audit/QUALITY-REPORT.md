# Kalite raporu

## Güçlü yanlar

- `strict` TypeScript, tek API istemcisi, fiyat ve yetki sunucuda.
- OAuth 2.1 + PKCE, güvenli depo, sipariş için tekrar anahtarı.
- Küçük bağımlılık listesi; Expo Router ile düz klasör yapısı.

## Bu dalda yapılanlar

[İlk bulgular](INITIAL-FINDINGS.md) tablosundaki güvenlik ve doğruluk sorunları giderildi, iş kuralları test edilebilir modüllere ayrıldı, testler, CI adımı, CodeQL ve belgeler eklendi. Rotalar ve derin bağlantılar değiştirilmedi. Kırıcı tek değişiklik: güncelleme sonrası bir kez yeniden giriş.

## Zayıf yanlar

| Konu | Açıklama |
|---|---|
| Test kapsamı | Yalnızca birim; ekranlar ve `Oturum`/`Sepet` sağlayıcıları testsiz |
| Cihaz doğrulaması | Temel akışlar yalnızca web önizlemesinde görüldü; cihazda değil |
| Tipler | API yanıtlarının bir bölümü `any`; çalışma anında şema doğrulaması yok |
| Büyük dosyalar | Ürün, ayarlar ve giriş ekranları tek dosyada uzun |
| Gözlemlenebilirlik | Çökme ya da hata raporlama yok |

## Sonraki adımlar

1. Cihazda uçtan uca deneme.
2. Çıkışta sunucu oturumunun kapandığını doğrulamak (gerekirse sunucu deposunda değişiklik).
3. Giriş ve ödeme için bileşen testleri.
