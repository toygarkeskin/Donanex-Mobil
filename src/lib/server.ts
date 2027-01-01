import { Platform } from "react-native";
import Constants from "expo-constants";
import { resolveServerUrl } from "@/lib/server-url";
import { STORAGE_KEYS, settingsStore } from "@/lib/storage";

/*
 * Uygulama hangi Donanex sunucusuna bağlanacak?
 *
 * Sıra:
 *  1. Kullanıcının "Sunucu adresi" ekranında girdiği adres (ör. tünel adresi);
 *     yalnızca adresin değiştirilebildiği derlemelerde (canChangeServer).
 *  2. EXPO_PUBLIC_API_URL ortam değişkeni (bağımsız derlemelerde zorunlu).
 *  3. Web önizlemesi: sayfanın kendi adresi (önizleme vekili API'yi aynı
 *     adresten veriyor).
 *  4. Telefonda Expo Go: geliştirme sunucusunun (Metro) çalıştığı bilgisayar.
 *     Expo Go zaten o bilgisayara bağlandığına göre Donanex de büyük olasılıkla
 *     aynı makinede, 8090 portunda.
 */
let taban = "";

/**
 * Sunucu adresi uygulamadan değiştirilebilir mi? Geliştirmede ve iç deneme derlemesinde evet.
 * Mağaza sürümünde hayır: kandırılan kullanıcı parolasını başka bir sunucuya gönderebilirdi.
 */
export const canChangeServer = () => __DEV__ || process.env.EXPO_PUBLIC_ALLOW_SERVER_CHANGE === "1";

function varsayilan(): string {
  const ortam = process.env.EXPO_PUBLIC_API_URL;
  if (ortam) return normalizeServerUrl(ortam);
  if (Platform.OS === "web" && typeof window !== "undefined") return window.location.origin;
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  return host ? `http://${host}:8090` : "http://localhost:8090";
}

export const normalizeServerUrl = (adres: string) => adres.trim().replace(/\/+$/, "");

export async function loadServerUrl(): Promise<string> {
  // Eski bir deneme derlemesinden kalan kayıt da mağaza sürümünde kullanılmaz.
  const kayitli = canChangeServer() ? await settingsStore.get(STORAGE_KEYS.sunucu) : null;
  taban = "";
  if (kayitli) {
    try {
      taban = resolveServerUrl(kayitli);
    } catch {
      // Eski sürümün kaydettiği, artık kabul edilmeyen adres: varsayılana dönülür.
      await settingsStore.del(STORAGE_KEYS.sunucu);
    }
  }
  if (!taban) taban = varsayilan();
  return taban;
}

export const getServerUrl = () => taban || varsayilan();
export const getDefaultServerUrl = varsayilan;

/** `null` kayıtlı adresi siler (varsayılana döner). Geçersiz adres hata atar. */
export async function setServerUrl(adres: string | null): Promise<string> {
  if (!canChangeServer()) throw new Error("Bu sürümde sunucu adresi değiştirilemez.");
  if (adres && adres.trim()) await settingsStore.set(STORAGE_KEYS.sunucu, resolveServerUrl(adres));
  else await settingsStore.del(STORAGE_KEYS.sunucu);
  return loadServerUrl();
}

/** Sunucunun verdiği "/yuklenen/..." gibi göreli görsel adresini tamamlar. */
export function imageSource(adres: string | null | undefined): string | undefined {
  if (!adres) return undefined;
  if (/^https?:\/\//.test(adres)) return adres;
  return `${getServerUrl()}${adres.startsWith("/") ? "" : "/"}${adres}`;
}
