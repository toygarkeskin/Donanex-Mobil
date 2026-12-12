# Yayın durumu

Etiketler: **DOĞRULANDI** (çalıştırılarak görüldü), **UYGULANDI** (kod var, cihazda denenmedi), **İYİLEŞTİRİLMELİ**, **ENGELLİ** (dış koşul gerekiyor), **YOK**, **GEÇERSİZ**.

| Alan | Durum |
|---|---|
| Tip kontrolü, lint, birim testleri, expo-doctor | DOĞRULANDI |
| iOS ve Android JavaScript paketleri (CI'de de) | DOĞRULANDI |
| API sözleşmeleri (yerel sunucu) | DOĞRULANDI |
| Kayıt, giriş, sepet, benzetim siparişi (web önizlemesi) | DOĞRULANDI |
| Oturum ve jeton yönetimi | UYGULANDI (kurallar testli) |
| Sunucu adresi güvenliği | UYGULANDI (denetim testli) |
| Sepet, sipariş, benzetim ödemesi | UYGULANDI |
| Erişilebilirlik | İYİLEŞTİRİLMELİ |
| Test kapsamı (ekran, uçtan uca) | İYİLEŞTİRİLMELİ |
| Başarım ölçümü | YOK |
| Push bildirimi | YOK |
| Universal / App Links | ENGELLİ (alan adı) |
| Üretim sunucusu | ENGELLİ |
| Mağaza hesapları ve imzalama | ENGELLİ |
| Gerçek ödeme | GEÇERSİZ (portföy projesi) |

## Expo Go ve yerel derleme

| | Expo Go | Yerel derleme |
|---|---|---|
| Durum | Bu dalda denenmedi | Hiç alınmadı |
| Sunucu | Geliştirme bilgisayarı ya da tünel | `EXPO_PUBLIC_API_URL` (https) zorunlu |
| İzin metinleri ve eklenti ayarları | Expo Go'nunkiler geçerli | `app.json` geçerli |

## Sonuç

Portföy incelemesi için: **küçük iyileştirmeler gerekiyor** (cihazda deneme ve güncel ekran görüntüleri).

Mağaza yayını için: **hazır değil** (üretim sunucusu, hesaplar, cihaz doğrulaması).
