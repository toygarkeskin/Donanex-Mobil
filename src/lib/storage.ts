import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { DEMO } from "@/lib/demo";

/*
 * İki ayrı depo:
 *  - gizli: yenileme jetonu. Telefonda işletim sisteminin şifreli deposu
 *    (Keychain / Keystore). Web önizlemesinde SecureStore yok; orada
 *    localStorage'a düşülüyor (yalnızca geliştirme önizlemesi). Tarayıcı demosunda
 *    jeton sekmeyle birlikte silinsin diye sessionStorage kullanılıyor.
 *  - ayar: sunucu adresi, misafir sepet kimliği gibi gizli olmayan değerler.
 */
const webDepo = () => (DEMO ? globalThis.sessionStorage : globalThis.localStorage);

const webGizli = {
  async get(k: string) {
    try {
      return webDepo()?.getItem(k) ?? null;
    } catch {
      return null;
    }
  },
  async set(k: string, v: string) {
    try {
      webDepo()?.setItem(k, v);
    } catch {
      /* depo kapalı */
    }
  },
  async del(k: string) {
    try {
      webDepo()?.removeItem(k);
    } catch {
      /* depo kapalı */
    }
  }
};

/*
 * iOS: jeton yalnızca cihaz kilidi açıkken okunur ve yedekle başka cihaza
 * taşınmaz. Android bu seçeneği yok sayar (anahtar zaten Keystore'da).
 */
const secenek = () => ({ keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });

export const secureStore = {
  get: (k: string) => (Platform.OS === "web" ? webGizli.get(k) : SecureStore.getItemAsync(k)),
  set: (k: string, v: string) => (Platform.OS === "web" ? webGizli.set(k, v) : SecureStore.setItemAsync(k, v, secenek())),
  del: (k: string) => (Platform.OS === "web" ? webGizli.del(k) : SecureStore.deleteItemAsync(k))
};

export const settingsStore = {
  async get(k: string) {
    try {
      return await AsyncStorage.getItem(k);
    } catch {
      return null;
    }
  },
  async set(k: string, v: string) {
    try {
      await AsyncStorage.setItem(k, v);
    } catch {
      /* yazılamazsa uygulama yine çalışır */
    }
  },
  async del(k: string) {
    try {
      await AsyncStorage.removeItem(k);
    } catch {
      /* yok sayılır */
    }
  }
};

export const STORAGE_KEYS = {
  yenileme: "donanex.yenileme",
  sunucu: "donanex.sunucu",
  sepet: "donanex.sepet",
  kurulum: "donanex.kurulum"
} as const;
