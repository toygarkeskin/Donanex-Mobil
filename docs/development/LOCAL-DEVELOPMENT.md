# Yerel geliştirme

## Gereksinimler

Node 26 (CI ile aynı), npm, çalışan bir [Donanex](https://github.com/toygarkeskin/Donanex) yığını (`docker compose up -d`, `http://localhost:8090`).

```bash
npm ci
npx expo start
```

Sunucu adresi kurallarını [bütünleşme belgesi](../api/BACKEND-INTEGRATION.md) anlatır.

## Web önizlemesi

`npx expo start` + **w** arayüzü açar ama veri gelmez: uygulama web'de API'yi sayfanın kendi adresinden ister ve Donanex sunucusu başka kökene CORS izni vermez. Web'de denemek için `/api` ile `/oauth` yollarını 8090'a ileten bir vekil gerekir; depoda böyle bir vekil yok.

## Denetimler

```bash
npx tsc --noEmit
npx expo lint
npm test
npx expo-doctor
```

## Kurallar

- Paket eklerken `npx expo install <paket>`.
- `ios/` ve `android/` elle oluşturulmaz; yerel ayar `app.json` ile yapılır.
- Testler `__tests__/` altındadır; ağ ve depo sahtelenir.

## Windows ve OneDrive

OneDrive içindeki projede Metro `node_modules`'ü okuyamayabilir ve kurulum çok yavaşlar. Klasörü OneDrive dışında tutup dizin bağlantısı kurun:

```powershell
mkdir "$env:LOCALAPPDATA\DonanexMobil\node_modules"
```

```powershell
cmd /c mklink /J node_modules "$env:LOCALAPPDATA\DonanexMobil\node_modules"
```

Expo Go yalnızca kendi içindeki yerel modülleri çalıştırır. Bu uygulamanın kullandıkları Expo Go'da vardır; yeni yerel kütüphane eklenirse geliştirme derlemesi gerekir.
