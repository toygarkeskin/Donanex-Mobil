# Test sonuçları

Tarih: 2026-12-12. Ortam: Windows 11, Node 26.10, npm 11.19. OneDrive içinde kurulum tamamlanamadığı için denetimler, aynı kaynakların OneDrive dışındaki bir kopyasında çalıştırıldı.

| Komut | Sonuç |
|---|---|
| `npx tsc --noEmit` | Hata yok |
| `npx expo lint` | Hata yok |
| `npx jest --ci` (`npm test`) | 6 dosya, 72 test geçti |
| `npx expo-doctor` | 20/20 denetim geçti |
| `npm audit --omit=dev` | Üretim bağımlılıklarında açık yok |
| `npx expo config --type introspect` | `RECORD_AUDIO` kaldırılıyor, mikrofon açıklaması yok |
| `npx expo export --platform android --platform ios` | iOS ve Android JavaScript paketleri üretildi (yerel derleme değil) |

Geliştirme araçları dahil kurulumda npm 20 "moderate" uyarı bildirdi; `--force` ile düzeltme kırıcı olduğu için uygulanmadı.

`npm audit` ve paket üretimi, `jetonOku` hata ayrımını yapan son küçük değişiklikten önce çalıştırıldı; diğer denetimler sonrasında yinelendi.

## Testlerin kapsadığı

Sunucu ve ödeme adresi denetimi, jeton yenileme kuralları, sunucuya bağlı jeton kaydı, API istemcisi (401 tekrarı, zaman aşımı, yol denetimi), OAuth `state`, QR ve bildirim bağlantısı ayrıştırma, istek sırası, sayfa birleştirme, para ve tarih biçimi.

## Çalıştırılmayanlar

| Test | Neden |
|---|---|
| Ekran (bileşen) ve uçtan uca testler | Yazılmadı |
| iOS / Android cihaz ya da benzetici | Bu çalışmada cihaz kullanılmadı |
| Giriş, sipariş ve ödeme akışlarının canlı denemesi | Yapılmadı; yalnızca [anonim uçlar](../api/BACKEND-INTEGRATION.md) denendi |
| CI ve CodeQL | Dal henüz gönderilmedi |
| Temiz `npm ci` (yeni kilit dosyasıyla) | CI'de doğrulanacak; kilit dosyasında mevcut paketlerin sürümü değişmedi |
