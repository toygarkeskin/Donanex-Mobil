import { STORAGE_KEYS, settingsStore, secureStore } from "@/lib/storage";

/*
 * Yenileme jetonu, onu veren sunucunun adresiyle birlikte saklanır ve yalnızca
 * o sunucuya gönderilir. Aksi halde sunucu adresi değişince (ekrandan, ortam
 * değişkeninden ya da geliştirme bilgisayarının IP'sinden) eski jeton yeni,
 * belki yabancı bir sunucuya giderdi.
 */
/** Depo okunamazsa hata atar (geçici olabilir, kayıt silinmez). */
export async function readRefreshToken(sunucuAdresi: string): Promise<string | null> {
  const ham = await secureStore.get(STORAGE_KEYS.yenileme);
  if (!ham) return null;
  try {
    const kayit = JSON.parse(ham) as { s?: unknown; t?: unknown };
    return kayit.s === sunucuAdresi && typeof kayit.t === "string" ? kayit.t : null;
  } catch {
    // Çözülemeyen kayıt (eski biçim): yeniden giriş istenir.
    await deleteRefreshToken();
    return null;
  }
}

export async function writeRefreshToken(sunucuAdresi: string, jeton: string): Promise<void> {
  await secureStore.set(STORAGE_KEYS.yenileme, JSON.stringify({ s: sunucuAdresi, t: jeton }));
}

export async function deleteRefreshToken(): Promise<void> {
  try {
    await secureStore.del(STORAGE_KEYS.yenileme);
  } catch {
    /* silinemeyen kayıt bir sonraki yazmada üzerine yazılır */
  }
}

/**
 * iOS Keychain uygulama silinince temizlenmiyor; yeniden kuran (belki başka)
 * kişi eski oturumla açmasın diye ilk açılışta jeton siliniyor.
 */
export async function cleanUpAfterReinstall(): Promise<void> {
  if (await settingsStore.get(STORAGE_KEYS.kurulum)) return;
  await deleteRefreshToken();
  await settingsStore.set(STORAGE_KEYS.kurulum, "1");
}
