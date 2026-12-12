# Derin bağlantı güvenliği

Şema: `donanexmobil://`. Expo Router `src/app/` altındaki her ekranı bu şemayla açılabilir yapar. Özel şemalar sahiplik doğrulamaz: başka bir uygulama aynı şemayı kaydedebilir.

| Konu | Durum |
|---|---|
| OAuth dönüşü | `donanexmobil://giris` hiçbir zaman işletim sistemine açtırılmaz; kod ağ yanıtının gövdesinden okunur |
| Parametreyle işlem | İncelenen ekranlarda yalnızca bağlantı açmakla sipariş, iptal, silme ya da sunucu değişikliği olmaz; hepsi kullanıcı dokunuşu ister |
| Sunucu adresi | `sunucu` ekranı adresi bağlantı parametresinden almaz |
| Korumalı ekranlar | Oturum yoksa girişe yönlendirir; yetki denetimi sunucudadır |
| Bildirim bağlantıları | `webYolunuEkranaCevir` yalnızca bilinen göreli yolları açar (testli) |

Açık konu: Universal Links / App Links kurulu değil. Alan adı olmadan kurulamaz.
