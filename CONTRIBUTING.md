# Katkı rehberi

Bu bir portföy projesidir, ama düzeltme ve öneriler memnuniyetle karşılanır.

1. Büyük bir değişiklikten önce bir issue açıp konuşun.
2. Depoyu çatallayın, `master`'dan dal açın.
3. Değişikliği yapın ve denetimlerin temiz olduğunu görün:
   ```bash
   npx tsc --noEmit
   npx expo lint
   npm test
   npx expo-doctor
   npx expo export --platform android --platform ios
   ```
4. Çekme isteğinde ne değiştiğini ve nasıl denendiğini yazın (şablon açılır).

**Kurallar:** parola, anahtar, `.env` ya da gerçek kişisel veri commit'lemeyin. Expo paketlerinin
sürümleri SDK'ya bağlıdır; yükseltmeyi `npx expo install --check` ile yapın. Çalıştırma adımları
[README](README.md)'de. Güvenlik açığı için [SECURITY.md](SECURITY.md).
