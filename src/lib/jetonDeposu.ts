import { ANAHTAR, ayar, gizli } from "./depo";

/*
 * Yenileme jetonu, onu veren sunucunun adresiyle birlikte saklanır ve yalnızca
 * o sunucuya gönderilir. Aksi halde sunucu adresi değişince (ekrandan, ortam
 * değişkeninden ya da geliştirme bilgisayarının IP'sinden) eski jeton yeni,
 * belki yabancı bir sunucuya giderdi.
 */
/** Depo okunamazsa hata atar (geçici olabilir, kayıt silinmez). */
export async function jetonOku(sunucuAdresi: string): Promise<string | null> {
  const ham = await gizli.get(ANAHTAR.yenileme);
  if (!ham) return null;
  try {
    const kayit = JSON.parse(ham) as { s?: unknown; t?: unknown };
    return kayit.s === sunucuAdresi && typeof kayit.t === "string" ? kayit.t : null;
  } catch {
    // Çözülemeyen kayıt (eski biçim): yeniden giriş istenir.
    await jetonSil();
    return null;
  }
}

export async function jetonYaz(sunucuAdresi: string, jeton: string): Promise<void> {
  await gizli.set(ANAHTAR.yenileme, JSON.stringify({ s: sunucuAdresi, t: jeton }));
}

export async function jetonSil(): Promise<void> {
  try {
    await gizli.del(ANAHTAR.yenileme);
  } catch {
    /* silinemeyen kayıt bir sonraki yazmada üzerine yazılır */
  }
}

/**
 * iOS Keychain uygulama silinince temizlenmiyor; yeniden kuran (belki başka)
 * kişi eski oturumla açmasın diye ilk açılışta jeton siliniyor.
 */
export async function ilkKurulumTemizligi(): Promise<void> {
  if (await ayar.get(ANAHTAR.kurulum)) return;
  await jetonSil();
  await ayar.set(ANAHTAR.kurulum, "1");
}
