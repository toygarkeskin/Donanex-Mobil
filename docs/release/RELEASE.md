# Yayın hazırlığı

Hiçbir mağazaya gönderim yapılmadı. Aşağıdakiler proje sahibinin onayı ve hesapları gerektirir.

## Derleme

`eas.json` iki profil tanımlar: `preview` (iç dağıtım, Android APK) ve `production`.

Bağımsız derlemede geliştirme bilgisayarı yoktur: `EXPO_PUBLIC_API_URL` EAS'in ilgili ortamında **https** bir adresle tanımlanmalıdır, yoksa uygulama `localhost`'a bağlanmaya çalışır.

```bash
npx eas-cli@latest env:create --environment preview --name EXPO_PUBLIC_API_URL --value https://ornek.alanadi --visibility plaintext
```

```bash
npx eas-cli@latest build --profile preview --platform android
```

İlk kullanımda EAS projeyi hesaba bağlar ve imza anahtarlarını kendisi yönetir; anahtarlar depoya konmaz.

## Gönderimden önce

- [ ] Kalıcı https sunucu
- [ ] iOS ve Android cihazda uçtan uca deneme
- [ ] Apple Developer ve Google Play hesapları
- [ ] Gizlilik politikası adresi, App Privacy ve Data safety formları
- [ ] İnceleme ekibi için demo hesabı (giriş kodu e-postayla gittiği için çözülmeli)
- [ ] Gerçek satış yoksa mağaza açıklamasında belirtilmesi; benzetim ödemesi incelemede reddedilebilir
- [ ] Ekran görüntüleri ve açıklamalar
