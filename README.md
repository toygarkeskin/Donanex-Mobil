<div align="center">

# Donanex Mobil

**Donanex pazaryerinin telefon uygulaması: Expo, React Native, TypeScript.**

[![CI](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ci.yml/badge.svg)](https://github.com/toygarkeskin/Donanex-Mobil/actions/workflows/ci.yml)
[![Sürüm](https://img.shields.io/github/v/release/toygarkeskin/Donanex-Mobil?label=s%C3%BCr%C3%BCm)](https://github.com/toygarkeskin/Donanex-Mobil/releases)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-green.svg)](LICENSE)
![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo)
![React Native 0.88](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=white)
![Portföy projesi](https://img.shields.io/badge/ama%C3%A7-portf%C3%B6y%20projesi-blue)

<img src="docs/screenshots/telefon-anasayfa.png" alt="Donanex Mobil ana sayfa" width="260">

</div>

Donanex çok satıcılı teknoloji pazaryerinin telefon uygulaması. Web sitesiyle **aynı API'yi** kullanır;
ayrı bir sunucu yoktur. Sunucu ve web sitesi: [toygarkeskin/Donanex](https://github.com/toygarkeskin/Donanex).

> **Proje durumu:** portföy ve okul projesidir; gerçek satış yapılmaz, ödeme benzetimdir. Mağazalarda
> yayımlanmadı ve yerel (standalone) derlemesi henüz alınmadı. Ayrıntı: [yayın durumu](docs/audit/RELEASE-READINESS.md).

## Ekranlar

| Sekme / ekran | Ne yapar |
|---|---|
| Ana sayfa | Canlı kategorilerden slider, kategoriler, son gelenler, mağazalar; bildirim zili |
| Ürünler | Arama (yazarken), kategori ve sıralama, sonsuz kaydırma |
| Ürün | Fotoğraf galerisi, adetli sepete ekleme, "Bunları da sepete ekleyebilirsiniz", yorumlar (fotoğraflı), soru-cevap, benzer ürünler, marka bağlantısı |
| Mağazalar / Mağaza | Bütün mağazalar (arama), mağaza vitrini ve ürünleri |
| Marka | Markayı satan mağazalar ve markanın ürünleri |
| Sepetim | Adet değiştirme, kaldırma, sorunlu satır uyarısı, tamamlayıcı öneriler; boşken genel öneriler |
| Siparişi tamamla / Ödeme | Kayıtlı adresle otomatik dolum, ödeme benzetimi, misafir takip kodu |
| Hesabım | QR ile giriş onayı (bilgisayardaki girişi kamerayla okutup sayı yazarak onaylama), siparişlerim ve detayı (iptal; teslimden sonra 14 gün içinde iade talebi, 2 yıl içinde arıza bildirimi / garanti; taleplerin durumu), bildirimler, adreslerim (ekle/düzenle/sil), ayarlar (ad, telefon, e-posta doğrulama, parola, iki adımlı doğrulama, hatırlanan cihazlar, kalan kurtarma kodu), güvenlik (puan, açık oturumlar ve uzaktan kapatma, son güvenlik olayları), destek taleplerim (yanıtlar, ekler), mağaza başvurusu, sipariş takibi, sunucu adresi, çıkış |
| Destek | Yeni talep; giriş yapmışsa PNG/JPEG/WebP/PDF ekleri |
| Yardım ve bilgiler | Hakkımızda, SSS, KVKK, gizlilik, çerez, mesafeli satış, iptal-iade, garanti, ödeme güvenliği (metin web'dekiyle aynı: `src/icerik/bilgiSayfalari.ts`) |
| Giriş / Kayıt / Parolamı unuttum | Parola + e-postaya gelen 6 haneli kod (e-postaya erişilemiyorsa tek kullanımlık kurtarma kodu); sıfırlama bağlantısı e-postayla gelir, web'de açılır |

Mağaza ve yönetim panelleri web sitesinde kalır (Hesabım › Mağazam web panelini açar). Parola
değişince sunucu bütün yenileme jetonlarını iptal ettiği için uygulama yeni parolayla giriş ister.

## Çalıştırma

Önce Donanex yığını bilgisayarda açık olmalı (`docker compose up -d`, site `http://localhost:8090`).

```bash
npm install
npx expo start
```

Telefona **Expo Go** kurup terminaldeki QR kodu okutun. Uygulama, Expo'nun çalıştığı bilgisayarı
bulup `http://<bilgisayar>:8090` adresine bağlanır.

- **iPhone:** Expo Go projeyi açmak için telefonda ve bilgisayarda **aynı Expo hesabıyla** giriş
  ister. Telefonda Expo Go → Profile → Log in; bilgisayarda `npx expo login`.
- **Windows PowerShell** "running scripts is disabled" derse komutları `npx.cmd` / `npm.cmd` ile
  çalıştırın (ayar değiştirmeye gerek yok).
- Tarayıcı önizlemesi (**w**) veri için API vekili ister:
  [yerel geliştirme](docs/development/LOCAL-DEVELOPMENT.md#web-önizlemesi).

Telefon bilgisayara aynı Wi-Fi'dan ulaşamıyorsa (güvenlik duvarı, misafir ağı):

1. Donanex klasöründe `node scripts/tunel.js` çalıştırın; bir `https://….trycloudflare.com` adresi verir.
2. Uygulamada **Hesabım → Sunucu adresi**'ne bu adresi yazın.
3. Expo Go da bilgisayara ulaşamıyorsa: `npx expo start --tunnel`.

Demo hesaplarının e-postaları (giriş kodu dahil) gerçek kutuya değil Mailpit'e gider:
`http://localhost:8093`.

> Bu bilgisayarda 8081 portunu McAfee (macmnsvc) tutuyor; Expo başka port isterse
> `npx expo start --port 8099` kullanın.

> Proje OneDrive içindeyse ve Metro modül bulamıyorsa:
> [yerel geliştirme](docs/development/LOCAL-DEVELOPMENT.md#windows-ve-onedrive).

Derleme ve mağaza hazırlığı: [yayın hazırlığı](docs/release/RELEASE.md).

## Mimari

```
src/
  app/          Expo Router ekranları ((sekmeler) = alt sekme çubuğu)
  components/   Ortak arayüz parçaları (UrunKart, OneriSeridi, Yorumlar, Sorular, …)
  lib/          api (HTTP istemcisi), giris (OAuth+PKCE), yenileme, sunucu, depo, bicim
  state/        Oturum ve Sepet (React context)
  tema.ts       Web sitesiyle aynı renk belirteçleri
```

### Kimlik doğrulama

Web sitesiyle aynı OAuth 2.1 yetkilendirme kodu + PKCE akışı, istemci `donanex-mobil`:

1. `GET /oauth/authorize` — `Accept: application/json` ile çağrılır (React Native 302'yi
   yakalayamaz), `prompt=login` ile (her girişte parola + kod; misafir sepeti bu adımda hesaba taşınır).
2. `POST /api/auth/sign-in` → e-postaya kod gider.
3. `POST /api/auth/sign-in/verify` → dönüş adresi `donanexmobil://giris?code=…` (hiç açılmaz, kod okunur).
4. `POST /oauth/token` → erişim jetonu bellekte, **yenileme jetonu cihazın güvenli deposunda**
   (Keychain / Keystore, `expo-secure-store`). Web istemcisinin yenileme jetonu gövdede hiç dönmez;
   bu ayrım sunucuda istemci kimliğine bağlı.

Yenileme aynı anda bir kez yapılır: sunucu döndürülen yenileme jetonunun ikinci kullanımını
hırsızlık sayıp bütün zinciri kapatır. Ağ hatası oturumu kapatmaz; jeton yalnızca onu veren sunucuya
gönderilir. Ayrıntı: [kimlik doğrulama](docs/security/AUTHENTICATION-FLOW.md).

### Misafir sepeti

Misafir sepet kimliği `X-Sepet` başlığıyla taşınır; sunucu yeni sepet açınca aynı başlıkla geri
verir. Girişte sepet kullanıcının sepetiyle birleşir.

## Güvenlik

Yenileme jetonu Keychain / Keystore'da, erişim jetonu bellekte tutulur. İnternetteki sunucu için
https zorunludur. Sertifika sabitleme yoktur. Ayrıntı ve kalan riskler:
[mobil güvenlik](docs/security/MOBILE-SECURITY.md); açık bildirmek için [SECURITY.md](SECURITY.md).

## Denetim

```bash
npx tsc --noEmit     # tip kontrolü
npx expo lint        # ESLint (expo yapılandırması)
npm test             # birim testleri (Jest)
npx expo-doctor      # bağımlılık ve yapılandırma denetimi
```

Güncel sonuçlar: [test sonuçları](docs/audit/TEST-RESULTS.md). `react-hooks/set-state-in-effect` kuralı
kapalı; gerekçesi `eslint.config.js`'te.

## Bilinen sınırlar

- Testler birim düzeyinde; ekran ve uçtan uca test yok.
- Push bildirimi yok; bildirimler uygulama içi listedir.
- Passkey ekleme, PDF ek indirme ve mağaza/yönetim paneli web'de.
- Ödemede sadakat puanı kullanılamıyor.
- Yalnızca dikey yön ve açık tema; arayüz dili Türkçe.

Tüm belgeler: [docs/](docs/README.md). Katkı: [CONTRIBUTING.md](CONTRIBUTING.md).

## Lisans

[MIT](LICENSE). Geliştirici: [Toygar Keskin](https://github.com/toygarkeskin).
