# Sunucu bütünleşmesi

Uygulamanın kendi sunucusu yoktur; web ile aynı API'yi kullanır. Sözleşmeler [toygarkeskin/Donanex](https://github.com/toygarkeskin/Donanex) deposunun `7f441d8` işlemesine karşı **kaynak kod okunarak** doğrulandı. Sunucu deposunda değişiklik yapılmadı.

Ayrıca yerelde çalışan bir Donanex sunucusuna karşı şu uçlar istekle denendi: sağlık, ürünler, kategoriler, ödeme kipi, misafir sepeti (`X-Sepet` ile ekle, oku, sil), PKCE ile `authorize`, geçersiz yenileme jetonu (401 `invalid_grant`) ve jetonsuz `/me` (401). Kayıt, giriş, sepet, sipariş ve benzetim ödemesi ayrıca [web önizlemesinde](../audit/TEST-RESULTS.md#web-önizlemesinde-elle-deneme) denendi.

## Sunucu adresi seçimi (`src/lib/sunucu.ts`)

1. **Hesabım → Sunucu adresi** ekranında kaydedilen adres.
2. `EXPO_PUBLIC_API_URL` (bağımsız derlemede zorunlu).
3. Web önizlemesinde sayfanın kendi adresi.
4. Expo Go'da geliştirme bilgisayarı, 8090 portu; yoksa `localhost:8090`.

Kullanıcının girdiği adres yalnızca şema, ana makine ve port içerebilir. `http` yalnızca yerel ağ adreslerinde kabul edilir. `EXPO_PUBLIC_API_URL` derleme yapanın sorumluluğundadır ve bu denetimden geçmez.

`EXPO_PUBLIC_` değişkenleri uygulama paketine gömülür; gizli değer konmaz.

## Ortamlar

| Ortam | Adres |
|---|---|
| Yerel | `docker compose up -d`, `http://<bilgisayar>:8090` |
| Uzaktan deneme | Sunucu deposundaki `node scripts/tunel.js` (https) |
| Üretim | Yayında bir üretim sunucusu yok |

## İstemci davranışı

- Zaman aşımı 20 sn (dosya yükleme 90 sn).
- Yalnızca 401'de bir kez tekrar; başka hiçbir istek kendiliğinden yinelenmez.
- Sipariş isteği `Idempotency-Key` taşır.
- Misafir sepeti `X-Sepet` başlığıyla taşınır.
