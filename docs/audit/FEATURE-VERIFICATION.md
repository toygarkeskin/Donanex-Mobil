# Özellik doğrulaması

Ekranın var olması özelliğin çalıştığını göstermez. Bu tabloda **Kod** = istemci kodu okundu ve uç sunucu deposunda (`7f441d8`) bulundu; **Test** = otomatik test var; **Cihaz** = gerçek cihazda ya da benzeticide denendi.

| Özellik | Kod | Test | Cihaz | Not |
|---|---|---|---|---|
| OAuth + PKCE girişi, kod ve kurtarma kodu | Evet | Kısmen (`state`, dönüş adresi) | Hayır | |
| Jeton yenileme ve saklama | Evet | Evet | Hayır | |
| Ana sayfa, ürünler, arama, süzme | Evet | Hayır | Hayır | |
| Ürün, varyant, yorum, soru-cevap | Evet | Hayır | Hayır | |
| Mağaza ve marka sayfaları | Evet | Hayır | Hayır | |
| Sepet (misafir ve üye) | Evet | Kısmen (istek sırası, sepet kimliği) | Hayır | Fiyat ve stok sunucuda |
| Sipariş ve benzetim ödemesi | Evet | Hayır | Hayır | Gerçek ödeme yapılmadı |
| iyzico ödeme sayfası | Evet | Kısmen (adres denetimi) | Hayır | Sağlayıcı kurulu değilse görünmez |
| Siparişler, iptal, iade, garanti | Evet | Hayır | Hayır | |
| Bildirimler | Evet | Kısmen (bağlantı eşleme) | Hayır | Uygulama içi liste; **push bildirimi yok** |
| Destek talebi ve ekler | Evet | Hayır | Hayır | PDF indirme yalnızca web |
| QR ile giriş onayı | Evet | Kısmen (kod ayrıştırma) | Hayır | |
| Veri dökümü, hesap silme | Evet | Hayır | Hayır | |
| Passkey | Kısmen | Hayır | Hayır | Listeleme, adlandırma, silme; ekleme web'de |
| Mağaza/yönetim paneli | Yok | | | Web'e yönlendirilir |
| Sadakat puanıyla ödeme | Yok | | | |
