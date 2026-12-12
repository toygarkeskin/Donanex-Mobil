# Depo envanteri

İnceleme tabanı: `a933379` (dal `master`). 91 izlenen dosya; `src/` altında 63 dosya, yaklaşık 9.800 satır.

## Teknoloji

| Alan | Kullanılan |
|---|---|
| Çatı | Expo SDK 58, React Native 0.88, React 19.3 |
| Dil | TypeScript 6, `strict` |
| Yönlendirme | Expo Router (`src/app/`) |
| Durum | React Context: `Oturum`, `Sepet`, `Favori`, `Mesaj` |
| Depolama | `expo-secure-store` (yenileme jetonu), AsyncStorage (sunucu adresi, misafir sepet kimliği) |
| Ağ | Tek istemci: `src/lib/api.ts` (`fetch`) |
| Sunucu | Ayrı depo: [toygarkeskin/Donanex](https://github.com/toygarkeskin/Donanex) (Express 5, PostgreSQL, Redis) |

## Klasörler

| Yol | İçerik |
|---|---|
| `src/app/` | Ekranlar ve gezinme |
| `src/components/` | Ortak arayüz parçaları |
| `src/lib/` | API, giriş, depo ve saf yardımcılar |
| `src/state/` | Context sağlayıcıları |
| `src/icerik/` | Bilgi sayfalarının metinleri |
| `assets/` | Simge ve açılış görselleri |
| `.github/` | CI, Dependabot, şablonlar, CODEOWNERS |

## Yapılandırma

- `app.json`: paket kimliği `com.donanex.mobil`, şema `donanexmobil`, dikey yön, açık tema.
- `ios/` ve `android/` klasörleri yok (Continuous Native Generation).
- İnceleme başında `eas.json` ve hiçbir test yoktu.
