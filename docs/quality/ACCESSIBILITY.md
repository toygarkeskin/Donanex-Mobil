# Erişilebilirlik

Bu belge kod incelemesine ve hesaplanan kontrast oranlarına dayanır. **VoiceOver ve TalkBack ile cihazda deneme yapılmadı**; WCAG uyumluluğu iddiası yoktur.

## Uygulananlar

- Düğme ve bağlantılarda `accessibilityRole`; simge düğmelerinde etiket.
- Alanlarda etiket ve ipucu (`accessibilityHint`).
- Hata uyarıları `alert` olarak işaretli; kısa mesajlar iOS'ta ayrıca duyurulur.
- Slider ve geçiş animasyonları "hareketi azalt" ayarına uyar.
- Sepette küçük adet düğmelerinin dokunma alanı genişletildi.

## Kontrast (`src/tema.ts`)

| Yazı / zemin | Oran |
|---|---|
| `murekkep900` / beyaz | 16,8 |
| `murekkep500` / beyaz | 5,1 |
| `murekkep500` / `murekkep50` | 4,7 |
| `marka600` / beyaz | 4,7 |
| `murekkep400` / beyaz | 3,6 (normal metin için yetersiz) |

`murekkep400` ile yazılan bilgi metinleri `murekkep500` yapıldı; renk artık simge ve yer tutucularda kullanılıyor.

## Açık işler

- Ekran okuyucuyla giriş, sepet, ödeme akışlarının denenmesi.
- Büyük yazı boyutunda (dinamik tip) taşma denetimi; sabit yükseklikli çipler risklidir.
- Kategori ve sıralama çipleri 34 pt yüksekliğinde (önerilen 44 pt).
