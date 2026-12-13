<div align="center">

<img src="assets/icon.png" alt="Donanex simgesi" width="96">

# Donanex Mobil

**Çok satıcılı Donanex donanım pazaryerinin telefon uygulaması: Expo, React Native ve TypeScript.**

[![CI](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ci.yml/badge.svg)](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ci.yml)
[![Android derlemesi](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/android-build.yml/badge.svg)](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/android-build.yml)
[![iOS derlemesi](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ios-build.yml/badge.svg)](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ios-build.yml)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-green.svg)](LICENSE)

[English](README.md) · [Özellikler](#özellikler) · [Bugün neler çalışıyor](#bugün-neler-çalışıyor) · [Başlangıç](#başlangıç) · [Belgeler](docs/README.md) · [Katkı](CONTRIBUTING.md)

</div>

> **Proje durumu:** portföy ve okul projesidir. Gerçek satış yapılmaz, ödeme
> benzetimdir. Uygulama hiçbir mağazada yayımlanmadı. Arayüz Türkçedir.

Uygulama Donanex web sitesiyle **aynı API'yi** kullanır; kendi sunucusu yoktur.
Sunucu ve web sitesi [toygarkeskin/Donanex](https://github.com/toygarkeskin/Donanex)
deposundadır.

## Ekran görüntüsü

<img src="docs/screenshots/home-screen.png" alt="Donanex Mobil ana ekranı" width="260">

Web önizlemesinde ana ekran; şimdiki kategori ızgarasından önce alındı.
Uygulamanın bir cihazdaki görünümünü göstermez.

## Özellikler

| Alan | Uygulamanın yaptıkları |
|---|---|
| Vitrin | Ana sayfa slider'ı ve bannerlar, kategoriler, markalar, mağazalar, arama, süzme, ürün varyantları ve galeri, fotoğraflı yorumlar, soru-cevap, öneriler |
| Alışveriş | Misafir sepeti, girişte hesaba taşıma, kupon, fiyat değişikliği onaylı ödeme, benzetim ya da sağlayıcı ödeme sayfası, tek seferlik takip kodu |
| Hesap | Kayıt, e-posta koduyla giriş, kurtarma kodları, oturumlar ve güvenilen cihazlar, QR ile giriş onayı, passkey listeleme ve silme, adresler, favoriler, puanlar, veri dökümü, hesap silme |
| Satış sonrası | Siparişler, iptal, iade, garanti talebi, bildirimler ve tercihleri, ekli destek talepleri, mağaza başvurusu |

Mağaza ve yönetim panelleri web sitesinde kalır.

## Bugün neler çalışıyor

"Testli", otomatik testi olduğu anlamına gelir. Gerçek cihazda yalnızca açılış,
ürünlerin yüklenmesi ve giriş doğrulandı (iPhone, Expo Go). Ayrıntı:
[özellik doğrulaması](docs/audit/feature-verification.md).

| Alan | Kod | Testli | Yapılmayan |
|---|---|---|---|
| Giriş, jeton yenileme ve saklama | var | kurallar, istemci, kurtarma koduyla giriş | Passkey ile giriş ve passkey ekleme |
| Sunucu adresi ve ödeme adresi denetimi | var | evet | Universal / App Links |
| Sepet | var | istek sırası, misafir kimliği, sayfa birleştirme | Çevrimdışı sepet |
| Ödeme ve siparişler | var | sipariş ve ödeme ekranları, iade kuralları | Sadakat puanıyla ödeme |
| Katalog, hesap, destek ekranları | var | ürün seçeneği, hesap ayarları | Push bildirimi, PDF ek indirme |
| Android ve iOS yerel projeleri | CI'da derlenir | — | İmzalı derleme, mağaza yayını |

## Teknoloji

Expo SDK 58, React Native 0.88, React 19.3, TypeScript 6 (strict), Expo Router,
React Context, `expo-secure-store`, AsyncStorage, Jest.

## Mimari

```mermaid
flowchart LR
  screens["src/app (ekranlar)"] --> features["src/features"]
  features --> lib["src/lib"]
  lib --> api["Donanex API"]
```

```text
__tests__/       birim ve bütünleşme testleri
assets/          simgeler ve açılış görseli
docs/            belgeler
scripts/         depo denetimleri
src/
  app/           rotalar (dışa açık yollar ve derin bağlantılar)
  components/    ortak arayüz
  content/       sabit bilgi sayfaları
  features/      account, auth, cart, catalog, orders, support
  hooks/         ortak hook'lar
  lib/           HTTP istemcisi, sunucu adresi, depolama, biçimlendirme
  theme/         renkler ve boşluklar
```

Ayrıntı (İngilizce): [mimari](docs/architecture/overview.md),
[proje yapısı](docs/architecture/project-structure.md),
[karar kayıtları](docs/adr/README.md).

## Sunucuyla bütünleşme

`/api` altında REST, `/oauth` altında OAuth. Fiyata, stoğa, indirime, toplama ve
ödeme durumuna sunucu karar verir. Sipariş isteği bir tekrar anahtarı taşır;
değişen fiyat onaylanmadan sipariş açılmaz. Bkz.
[API sözleşmeleri](docs/api/api-contracts.md) ve
[bütünleşme](docs/api/backend-integration.md).

## Kimlik doğrulama

PKCE'li OAuth 2.1 yetkilendirme kodu (istemci `donanex-mobil`), ardından e-postaya
gelen kod. Erişim jetonu bellekte durur; dönen yenileme jetonu Keychain /
Keystore'dadır ve yalnızca onu veren sunucuya gönderilir. Bkz.
[kimlik doğrulama akışı](docs/security/authentication-flow.md).

## Başlangıç

Gerekenler: Node 26, npm, çalışan bir Donanex sunucusu (`docker compose up -d`,
8090 portu) ve telefonda Expo Go.

```bash
npm ci
npx expo start
```

QR kodu okutun. Diğer ağ düzenleri, web önizlemesi ve Windows notları:
[başlangıç](docs/development/getting-started.md) ve
[sorun giderme](docs/development/troubleshooting.md). Ayarlar:
[yapılandırma](docs/development/configuration.md).

## Testler

```bash
npx tsc --noEmit
npx expo lint
npm test
npx expo-doctor
node scripts/check-docs.mjs
```

Bkz. [test yaklaşımı](docs/development/testing-strategy.md) ve güncel
[sonuçlar](docs/audit/test-results.md).

## Android derlemesi

CI her çekme isteğinde bir debug APK derler. Yerelde JDK ve Android SDK ile:

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleDebug
```

Debug APK, Metro çalışırken açılır. [Ayrıntı](docs/release/android-build.md).

## iOS derlemesi

CI imzasız bir iOS Simulator uygulaması derler. Yerelde macOS ve Xcode 26.4 ya da
üstü gerekir:

```bash
npx expo run:ios
```

Simulator derlemesi gerçek cihazlar hakkında bir şey söylemez.
[Ayrıntı](docs/release/ios-build.md).

## EAS derlemeleri

`eas.json` içinde `preview` ve `production` profilleri var. Bağımsız derleme,
https bir sunucuya ayarlanmış `EXPO_PUBLIC_API_URL` ister. Henüz EAS derlemesi
alınmadı. [Ayrıntı](docs/release/eas-configuration.md).

## Güvenlik

[Mobil güvenlik](docs/security/mobile-security.md) ve
[tehdit modeli](docs/security/threat-model.md) belgelerine bakın. Açık bildirmek
için [SECURITY.md](SECURITY.md).

## Bilinen sınırlar

- Ekran testleri yalnızca bazı ekranlarda var, uçtan uca test yok; akışların çoğu
  gerçek cihazda doğrulanmadı.
- Push bildirimi yok; bildirimler uygulama içi listedir.
- Passkey ekleme, PDF ek indirme ve mağaza panelleri yalnızca web'de.
- Yalnızca dikey yön ve açık tema; arayüz yalnızca Türkçe.
- Üretim sunucusu, sertifika sabitleme ve çökme raporlama yok.

## Belgeler

Tümü [docs/](docs/README.md) altında listelenir;
[yol haritası](docs/roadmap.md) ve
[yayın durumu](docs/audit/release-readiness.md) dahil.

## Katkı

[CONTRIBUTING.md](CONTRIBUTING.md) ve
[davranış kuralları](CODE_OF_CONDUCT.md).

## Lisans

[MIT](LICENSE). Geliştirici: [Toygar Keskin](https://github.com/toygarkeskin).
