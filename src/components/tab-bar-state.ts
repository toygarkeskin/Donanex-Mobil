import { useSyncExternalStore } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";

/*
 * Sekme çubuğunun küçülme durumu. Aşağı kaydırınca çubuk küçülür, yukarı
 * kaydırınca açılır. Sekme ekranları kaydırmayı bildirir, çubuk dinler.
 */
let kucuk = false;
let sonY = 0;
const dinleyenler = new Set<() => void>();

function ayarla(deger: boolean) {
  if (kucuk === deger) return;
  kucuk = deger;
  dinleyenler.forEach((fn) => fn());
}

export function expandTabBar() {
  sonY = 0;
  ayarla(false);
}

export function followScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
  const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
  const y = contentOffset.y;
  if (y <= 24) {
    sonY = Math.max(0, y);
    ayarla(false);
    return;
  }
  // Sayfa sonundaki yaylanma "yukarı kaydırma" sayılmasın.
  if (y + layoutMeasurement.height > contentSize.height - 8) {
    sonY = y;
    return;
  }
  // Küçük titremeler birikir, yön ancak belirginleşince değişir.
  if (Math.abs(y - sonY) < 10) return;
  ayarla(y > sonY);
  sonY = y;
}

export function useTabBarMinimized() {
  return useSyncExternalStore(
    (fn) => {
      dinleyenler.add(fn);
      return () => dinleyenler.delete(fn);
    },
    () => kucuk,
    () => false
  );
}
