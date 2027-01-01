/*
 * Tarayıcıda gezilen tanıtım derlemesi (EXPO_PUBLIC_DEMO=1). Telefon derlemelerinde kapalıdır.
 *
 * Demoda parola sorulmaz ve hiçbir değişiklik gönderilmez. Asıl engel sunucudadır;
 * buradaki denetim isteği hiç yola çıkarmadan anlaşılır bir mesaj gösterir.
 */
export const DEMO = process.env.EXPO_PUBLIC_DEMO === "1";

export const DEMO_MESAJI = "Demo yalnızca gezmek içindir; değişiklik kaydedilmez.";

/** Demo oturumunu açıp kapatan uçlar dışında yazan istek yoktur. */
const IZINLI_YAZMA = new Set(["/auth/demo", "/auth/sign-out", "/oauth/token", "/oauth/revoke"]);

export function isAllowedInDemo(method: string, yol: string): boolean {
  const sade = yol.split("?")[0] ?? "";
  // GET olduğu halde sunucuda kayıt yazan uç.
  if (sade.startsWith("/me/data-export")) return false;
  return method === "GET" || IZINLI_YAZMA.has(sade);
}
