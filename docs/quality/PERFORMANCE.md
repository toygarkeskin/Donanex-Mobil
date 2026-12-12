# Başarım

**Ölçüm yapılmadı**; hız iddiası yoktur.

Koddan görülenler:

- Uzun listeler `FlatList` ile sanallaştırılır.
- Aramada 350 ms bekleme; sayfalar yinelenmeden istenir.
- Görseller `expo-image` ile önbelleklenir.
- Ürün sayfasındaki yorum ve soru listeleri sanallaştırılmaz (sayfa başına 5 kayıt).

Ölçüm için öneri: sürüm derlemesinde açılış süresi ve ürün listesinde kaydırma kare hızı. Sorun görülmeden `memo` eklenmemelidir.
