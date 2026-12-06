# Güvenlik politikası

## Güvenlik açığı bildirme

Bir güvenlik açığı bulduysanız **herkese açık issue açmayın.** GitHub'ın özel bildirim kanalını
kullanın: depoda **Security → Report a vulnerability**
([doğrudan bağlantı](https://github.com/toygarkeskin/Donanex-Mobil/security/advisories/new)).

Bildirimde etkilenen ekran ya da dosya, yeniden üretme adımları ve beklenen/gözlenen sonuç işi
kolaylaştırır. Bildirimi birkaç gün içinde yanıtlamaya çalışırım. Bu bir portföy projesi olduğu için
ödül (bug bounty) yoktur.

## Kapsam

- Bu depodaki uygulama kodu: ekranlar, API istemcisi, oturum ve jeton yönetimi.
- Sunucu tarafı (kimlik sunucusu, API) ayrı depodadır:
  [toygarkeskin/Donanex](https://github.com/toygarkeskin/Donanex/security/policy).
- Kapsam dışı: kendi kurulumunuzdaki yanlış yapılandırma ve bağımlılıkların kendi açıkları (bunlar için
  Dependabot ve güvenlik uyarıları açık).

## Uygulamadaki önlemler

- Oturum: OAuth 2.1 yetkilendirme kodu + PKCE; yenileme jetonu cihazın güvenli deposunda
  (Keychain / Keystore, `expo-secure-store`), erişim jetonu yalnızca bellekte.
- Yenileme aynı anda tek kez yapılır; sunucu ikinci kullanımı hırsızlık sayıp zinciri kapatır.
- Hesap silme ve kişisel veri dökümü uygulamadan yapılabilir (Hesabım → Ayarlar).

## Desteklenen sürümler

Yalnızca `master` dalının son hâli desteklenir.
