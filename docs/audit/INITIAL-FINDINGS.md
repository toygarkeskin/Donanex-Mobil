# İlk bulgular

Satır numaraları inceleme tabanı `a933379` içindir. "Durum" sütunu bu dalı anlatır.

## Güvenlik

| # | Önem | Yer | Bulgu | Durum |
|---|---|---|---|---|
| G1 | Yüksek | `src/app/sunucu.tsx:36` | Çıkış yalnızca `kullanici` doluyken yapılıyordu. Oturum geri yüklenememişken sunucu adresi değişirse saklı yenileme jetonu **yeni sunucuya** gönderilebiliyordu. | Düzeltildi: jeton onu veren sunucuya bağlı (`src/lib/jetonDeposu.ts`), sunucu değişiminde her durumda temizlik. |
| G2 | Orta | `src/app/sunucu.tsx:31` | Adres yalnızca `^https?://` ile denetleniyordu: internette şifresiz http, `kullanici@makine`, yol ve sorgu kabul ediliyordu; onay sorulmuyordu. | Düzeltildi: `src/lib/adres.ts`, onay penceresi, sağlık yanıtında `service` denetimi. |
| G3 | Orta | `src/lib/api.ts:71` | `http` ile başlayan yol olduğu gibi kullanılıyor, `Authorization` her ana makineye eklenebiliyordu (mevcut çağrılarda sömürülen bir yol bulunmadı). | Düzeltildi: yalnızca göreli yol. |
| G4 | Düşük | `src/app/ayarlar.tsx:156` | Kişisel veri dökümü önbellekte kalıcı duruyordu. | Azaltıldı: çıkışta ve sonraki açılışta siliniyor. |
| G5 | Düşük | `src/lib/depo.ts` | iOS Keychain uygulama silinince temizlenmiyor; yeniden kurulumda eski oturum açılabiliyordu. | Düzeltildi: ilk açılış temizliği, `WHEN_UNLOCKED_THIS_DEVICE_ONLY`. |

## Doğruluk ve güvenilirlik

| # | Önem | Yer | Bulgu | Durum |
|---|---|---|---|---|
| D1 | Yüksek | `src/state/Oturum.tsx:65` | Yenilemedeki **her** hata (çevrimdışı açılış dahil) jetonu siliyor, kullanıcı kalıcı olarak çıkıyordu. | Düzeltildi: yalnızca 400/401/403 (`src/lib/yenileme.ts`). |
| D2 | Orta | `src/state/Oturum.tsx:182` | Çıkış sırasında süren yenileme, çıkıştan sonra yeni jeton yazabiliyordu. | Düzeltildi: süren yenileme beklenir, geç gelen jeton iptal edilir. |
| D3 | Orta | `src/state/Oturum.tsx:83` | `/me` ağ hatası kullanıcıyı oturumsuz gösteriyordu. | Düzeltildi. |
| D4 | Orta | `src/lib/api.ts:92` | İsteklerde zaman aşımı yoktu. | Düzeltildi: 20 sn, dosya yükleme 90 sn. |
| D5 | Orta | `src/app/odeme/index.tsx:157` | Sipariş sonrası sepet bir daha yüklenmiyor, Sepet sekmesi süresiz dönüyordu. | Düzeltildi. |
| D6 | Orta | `src/state/Sepet.tsx:75` | Yüklenemeyen sepet "Sepetiniz boş" görünüyor; eşzamanlı yanıtlar birbirini ezebiliyordu. | Düzeltildi: istek sırası ve hata durumu. |
| D7 | Orta | `src/app/(sekmeler)/urunler.tsx:73` | Eski süzgecin geç yanıtı yeni listeye karışabiliyordu. | Düzeltildi: `useSayfaliListe`. |
| D8 | Orta | `magaza/[slug].tsx:77`, `marka/[slug].tsx:81`, `siparisler/index.tsx:44`, `talepler/index.tsx:55` | Aynı sayfa iki kez istenip yinelenen satır eklenebiliyordu. | Düzeltildi. |
| D9 | Orta | `src/app/qr-onay.tsx:65` | Reddedilen QR kamerada durdukça sunucuya tekrar tekrar gönderiliyordu. | Düzeltildi. |
| D10 | Orta | `src/app/odeme/[siparis].tsx:106` | Android'de `openBrowserAsync` hemen döndüğü için ödeme durumu tarayıcı kapanmadan sorulabiliyordu; sonuç öğrenilemezse mesaj yoktu. | Düzeltildi; **Android cihazda doğrulanmadı**. |
| D11 | Düşük | `Yorumlar.tsx:96`, `Sorular.tsx:51` | Ağ hatası "henüz yorum/soru yok" görünüyordu. | Düzeltildi. |

## Depo ve süreç

| # | Bulgu | Durum |
|---|---|---|
| S1 | Hiç test yoktu. | Birim testleri eklendi. |
| S2 | CI test çalıştırmıyor, kod taraması yoktu. | CI'ye test adımı ve CodeQL eklendi. |
| S3 | `eas.json` yoktu. | Kimlik bilgisiz derleme profilleri eklendi. |
| S4 | README "telefonda çerez yok" diyordu; React Native yerel çerez deposu kullanır. | Düzeltildi. |

## Açık kalanlar

- Mobil istemcinin çıkışı: `/oauth/revoke` yalnızca yenileme zincirini iptal eder; sunucu oturumu `dnx_sso` çerezi gönderilirse kapanır. Cihazda doğrulanmalı; sunucuda jetonla oturum kapatma daha sağlam olur.
- Ödemede sadakat puanı kullanılamıyor (sunucu `loyaltyPoints` kabul ediyor).
- Passkey ekleme yalnızca web'de.
