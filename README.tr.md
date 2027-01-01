<div align="center">

<img src="assets/icon.png" alt="Donanex simgesi" width="104">

# Donanex Mobil

**Çok satıcılı Donanex donanım pazaryerinin telefon uygulaması.**

Expo · React Native · TypeScript; iOS ve Android için tek kod tabanı.

[![CI](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ci.yml/badge.svg)](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ci.yml)
[![Android build](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/android-build.yml/badge.svg)](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/android-build.yml)
[![iOS build](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ios-build.yml/badge.svg)](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ios-build.yml)
[![Durum](https://img.shields.io/badge/durum-portf%C3%B6y%20projesi-yellow.svg)](docs/roadmap.md)
[![Platformlar](https://img.shields.io/badge/platform-iOS%20%7C%20Android-lightgrey.svg)](#platform-desteği)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-blue.svg)](LICENSE)

[🇬🇧 English](README.md) · [Ekran görüntüleri](#ekran-görüntüleri) · [Bugün neler çalışıyor](#bugün-neler-çalışıyor) · [Kurulum](#kurulum) · [Belgeler](docs/README.md) · [Katkı](CONTRIBUTING.md)

</div>

---

> **Proje durumu: portföy ve okul projesi, ve çalışıyor.** Gezinme, sepet, giriş
> ve benzetim ödemeli sipariş gerçek Donanex sunucusuna karşı yazıldı. Gerçek
> satış yapılmaz, uygulama hiçbir mağazada değil ve akışların çoğu telefonda
> doğrulanmadı. Dürüst tablo [Bugün neler çalışıyor](#bugün-neler-çalışıyor)
> bölümünde; gerisi [yol haritasında](docs/roadmap.md).

## Donanex Mobil nedir?

Çok satıcılı bir bilgisayar donanımı mağazası, cebinizde. Donanex web sitesiyle
aynı API'yi kullanır, kendi sunucusu yoktur; arka uç ve web sitesi
[toygarkeskin/Donanex](https://github.com/toygarkeskin/Donanex) deposunda.
Arayüz Türkçe, belgeler İngilizcedir; bu dosya README'nin Türkçe karşılığıdır.

Üç ilke üzerine kurulu:

1. **Kararı sunucu verir.** Fiyat, stok, indirim ve ödeme durumu telefonda
   hesaplanmaz. Fiyat değiştiyse yeniden onay istenir.
2. **Jetonlar yerinde kalır.** Erişim jetonu yalnızca bellekte, dönen yenileme
   jetonu Keychain / Keystore'da tutulur ve yalnızca onu veren sunucuya
   gönderilir.
3. **İddialar denetlenir.** İki yerel proje de CI'da derlenir; belgeler test
   edileni, yalnızca var olandan ayırır.

## Ekran görüntüleri

<table>
  <tr>
    <td width="25%"><img src="docs/screenshots/home.png" alt="Arama, kategori kısayolları ve afiş bulunan ana sayfa"></td>
    <td width="25%"><img src="docs/screenshots/products.png" alt="Arama ve kategori süzgeçli ürün listesi"></td>
    <td width="25%"><img src="docs/screenshots/product.png" alt="Fiyat, fotoğraf ve stok bilgisi olan ürün sayfası"></td>
    <td width="25%"><img src="docs/screenshots/info.png" alt="Yardım ve bilgi sayfaları"></td>
  </tr>
  <tr>
    <td align="center">Ana sayfa</td>
    <td align="center">Ürünler</td>
    <td align="center">Ürün</td>
    <td align="center">Yardım</td>
  </tr>
</table>

Görüntüler uygulamanın telefon boyutundaki web önizlemesinden, yerel bir
sunucudaki deneme verisiyle alındı. Cihaz fotoğrafı değildir.

## Bugün neler çalışıyor

"Testli", otomatik testi olduğu anlamına gelir. Gerçek cihazda yalnızca açılış,
ürünlerin yüklenmesi ve giriş doğrulandı (iPhone, Expo Go). Ayrıntı:
[özellik doğrulaması](docs/audit/feature-verification.md).

| Alan | Şu an çalışan | Testli | Henüz yapılmayan |
|---|---|---|---|
| **Vitrin** | Slayt, kategoriler, markalar, mağazalar, arama, süzgeçler, seçenekler, yorumlar, sorular, öneriler | Seçenek ve adet | Çevrimdışı gezinme |
| **Sepet** | Misafir sepeti, girişte birleştirme, kupon | İstek sırası, birleştirme, yükleme hatası | Çevrimdışı sepet |
| **Ödeme** | Fiyat değişiminde onay, sadakat puanı, benzetim ya da sağlayıcı ödeme sayfası, takip kodu | Sipariş, puan ve ödeme ekranları | — |
| **Giriş** | E-posta kodu, kurtarma kodları, QR onayı, oturumlar, güvenilen cihazlar | Jeton kuralları, kurtarma koduyla giriş | Passkey ile giriş ve passkey ekleme |
| **Hesap** | Adresler, favoriler, puanlar, veri dökümü, hesap silme | Ayarlar ve adres ekranları | — |
| **Satış sonrası** | Siparişler, iptal, iade, garanti, bildirimler, destek talepleri | Sipariş, iade, garanti ve destek ekranları | Push bildirimi, PDF ek indirme |
| **Sunucu adresi** | Geliştirme ve deneme derlemelerinde değiştirilir; kullanılmadan önce denetlenir | Evet | Universal / App Links |

Mağaza ve yönetici panelleri web sitesindedir.

## Platform desteği

| | iOS | Android |
|---|---|---|
| En düşük sürüm | iOS 16.4 | Android 7 |
| CI'da derlenir | ✅ Simulator uygulaması | ✅ debug APK |
| Bir insan denedi | iPhone'da Expo Go: açılış, ürünler, giriş | Henüz değil |
| Paket | yok | yok |

Etiketli son yayın [v1.0.0](https://github.com/toygarkeskin/Donanex-Mobil/releases/tag/v1.0.0);
yalnız kaynak kodu içerir: kurulabilir paket ve mağaza sürümü yok. İmzalama ve
yayın, proje sahibinin hesaplarını gerektirir
([yayın durumu](docs/audit/release-readiness.md)).

## Kurulum

Node 26, npm, çalışan bir Donanex sunucusu (`docker compose up -d`, 8090 portu)
ve telefonda Expo Go gerekir.

```bash
git clone https://github.com/toygarkeskin/Donanex-Mobil.git
cd Donanex-Mobil
npm ci
npx expo start
```

QR kodu okutun. Diğer ağ düzenleri, web önizlemesi ve Windows notları
[başlangıç](docs/development/getting-started.md) ve
[sorun giderme](docs/development/troubleshooting.md) belgelerinde. Ayarlar
[yapılandırma](docs/development/configuration.md) belgesinde.

### Denetimler

```bash
npx tsc --noEmit
npx expo lint
npm test
npx expo-doctor
node scripts/check-docs.mjs
```

### Yerel derlemeler

| Platform | Bilgisayarda | Kılavuz |
|---|---|---|
| Android | `npx expo prebuild --platform android`, sonra `android/` içinde `./gradlew assembleDebug` | [Android](docs/release/android-build.md) |
| iOS | `npx expo run:ios` (macOS, Xcode 26.4+) | [iOS](docs/release/ios-build.md) |
| EAS | `preview` ve `production` profilleri; https sunucu gerekir | [EAS](docs/release/eas-configuration.md) |

## Mimariye kısa bakış

```text
┌──────────────────────────────────────────────────────────┐
│  Ekranlar           src/app        (Expo Router)          │
├──────────────────────────────────────────────────────────┤
│  Özellikler         src/features                          │
│    auth · account · cart · catalog · orders · support     │
├──────────────────────────────────────────────────────────┤
│  Ortak              src/lib · components · hooks · theme  │
│    HTTP istemcisi, sunucu adresi, güvenli saklama, biçim  │
└───────────────────────────┬──────────────────────────────┘
                            │  REST /api · OAuth 2.1 + PKCE /oauth
┌───────────────────────────┴──────────────────────────────┐
│  Donanex sunucusu   toygarkeskin/Donanex                  │
│    fiyat, stok, sipariş, ödeme, oturum                    │
└──────────────────────────────────────────────────────────┘
```

Devamı: [mimari](docs/architecture/overview.md),
[karar kayıtları](docs/adr/README.md),
[API sözleşmeleri](docs/api/api-contracts.md),
[giriş akışı](docs/security/authentication-flow.md).

## Proje yapısı

```text
.github/         iş akışları, issue ve PR şablonları
__tests__/       birim ve bütünleştirme testleri
assets/          simgeler ve açılış görseli
docs/            belgeler
demo/            salt okunur tarayıcı demosu: derleme betiği ve sunucu dosyaları
scripts/         depo denetimleri
src/
  app/           ekranlar; dosya adları açık yollar ve derin bağlantılardır
  features/      account, auth, cart, catalog, orders, support
  components/    ortak arayüz parçaları
  content/       sabit bilgi sayfaları
  hooks/         ortak kancalar
  lib/           HTTP istemcisi, sunucu adresi, saklama, biçimlendirme
  theme/         renkler ve boşluklar
```

## Belgeler

| Buradan başlayın | Sonra |
|---|---|
| [Belge dizini](docs/README.md) | [Yol haritası](docs/roadmap.md) |
| [Başlangıç](docs/development/getting-started.md) | [Tehdit modeli](docs/security/threat-model.md) |
| [Değişiklik günlüğü](CHANGELOG.md) | [Sözlük](docs/glossary.md) |

## Katkı

Düzeltmeler, cihaz deneme raporları ve öneriler memnuniyetle karşılanır:
[CONTRIBUTING.md](CONTRIBUTING.md) ve
[davranış kuralları](CODE_OF_CONDUCT.md).

## Güvenlik

Açıkları issue olarak değil, [SECURITY.md](SECURITY.md) dosyasında anlatıldığı
gibi özel olarak bildirin.

## Bilinen sınırlar

- Ekran testleri yalnızca bazı ekranlarda var, uçtan uca test yok; akışların
  çoğu gerçek cihazda doğrulanmadı.
- Push bildirimi yok; bildirimler uygulama içi listedir.
- Passkey ekleme, PDF ek indirme ve mağaza panelleri yalnızca web'de.
- Yalnızca dikey ve açık tema; arayüz yalnızca Türkçe.
- Canlı sunucu, sertifika sabitleme ve çökme raporlama yok.

## Lisans

[MIT](LICENSE). Geliştirici: [Toygar Keskin](https://github.com/toygarkeskin).
