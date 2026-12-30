import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { ApiError, api } from "@/lib/api";
import { getServerUrl } from "@/lib/server";
import { useReducedMotion } from "@/components/motion";

/*
 * Yılbaşı görünümü: panelde açıksa { mesaj, kar }, değilse null
 * (Yönetim → Yılbaşı görünümü; GET /api/site-settings/newyear). Son günü sunucu
 * denetler: süresi dolan ayar hiç gelmez. Ayar hiç okunamadıysa ya da sunucu bu
 * ayarı tanımıyorsa uygulama normal görünür.
 */
export interface NewYearSetting {
  mesaj: string;
  kar: boolean;
}

interface NewYearState {
  ayar: NewYearSetting | null;
  /** Süsler hareket etsin mi: "hareketi azalt" kapalı ve kullanıcı durdurmadı. */
  hareketli: boolean;
  /** Durdurma düğmesi: sistemde "hareketi azalt" açıksa gerekmez (undefined). */
  hareketiDegistir?: () => void;
  yenile: () => Promise<void>;
}

/** Web sitesiyle aynı: açık uygulama değişikliği en geç bir dakikada görür. */
const YENILEME_ARALIGI_MS = 60_000;

const Baglam = createContext<NewYearState>({ ayar: null, hareketli: false, yenile: async () => {} });

export const useNewYear = () => useContext(Baglam);

/** Beklenen biçimde olmayan yanıt "kapalı" sayılır. */
export function parseNewYear(yanit: unknown): NewYearSetting | null {
  const veri = (yanit as { data?: { message?: unknown; snow?: unknown } | null } | null)?.data;
  if (typeof veri?.message !== "string" || !veri.message.trim()) return null;
  return { mesaj: veri.message, kar: veri.snow === true };
}

export function NewYearProvider({ children }: { children: ReactNode }) {
  const [ayar, setAyar] = useState<NewYearSetting | null>(null);
  // Yalnızca bellekte: cihaza bir şey yazılmaz.
  const [durduruldu, setDurduruldu] = useState(false);
  const azalt = useReducedMotion();
  const sonIstek = useRef(0);
  const ayarSunucusu = useRef("");

  const yenile = useCallback(async () => {
    const istek = ++sonIstek.current;
    const sunucu = getServerUrl();
    let yeni: NewYearSetting | null = null;
    try {
      yeni = parseNewYear(await api.get("/site-settings/newyear"));
    } catch (e) {
      // Geçici hatada süsler yanıp sönmesin: aynı sunucunun son bilinen durumu kalır.
      // 4xx ise sunucu bu ayarı tanımıyor demektir (eski sürüm): kapalı.
      const gecici = !(e instanceof ApiError) || e.durum === 0 || e.durum === 429 || e.durum >= 500;
      if (gecici && ayarSunucusu.current === sunucu) return;
    }
    // Geç gelen eski yanıt yenisini ezmesin; sunucu bu arada değiştiyse yanıt geçersiz.
    if (istek !== sonIstek.current || sunucu !== getServerUrl()) return;
    ayarSunucusu.current = sunucu;
    // Değişmeyen ayar ekranları yeniden çizdirmesin.
    setAyar((eski) => (eski?.mesaj === yeni?.mesaj && eski?.kar === yeni?.kar ? eski : yeni));
  }, []);

  useEffect(() => {
    let sayac: ReturnType<typeof setInterval> | undefined;
    const baslat = () => {
      clearInterval(sayac);
      void yenile();
      sayac = setInterval(() => void yenile(), YENILEME_ARALIGI_MS);
    };
    baslat();
    // Arka planda istek atılmaz; uygulamaya dönünce hemen bakılır.
    const abonelik = AppState.addEventListener("change", (durum) => {
      if (durum === "active") baslat();
      else clearInterval(sayac);
    });
    return () => {
      clearInterval(sayac);
      abonelik?.remove();
    };
  }, [yenile]);

  const deger = useMemo<NewYearState>(
    () => ({
      ayar,
      hareketli: ayar !== null && !azalt && !durduruldu,
      hareketiDegistir: azalt ? undefined : () => setDurduruldu((d) => !d),
      yenile
    }),
    [ayar, azalt, durduruldu, yenile]
  );
  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>;
}
