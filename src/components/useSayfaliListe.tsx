import { errorMessage } from "@/lib/errors";
import { useCallback, useRef, useState } from "react";
import { View } from "react-native";
import { birlestir } from "@/lib/birlestir";
import { Buton, Uyari, Yukleniyor } from "@/components/Ui";
import { bosluk } from "@/tema";

export interface SayfaYaniti<T> {
  items: T[];
  page: number;
  pages: number;
  total?: number;
}

/**
 * Sayfalı liste: eski süzgecin geç gelen yanıtı yok sayılır, aynı sayfa iki kez
 * istenmez, "devamı" hatası gösterilir. `getir` useCallback ile sabit olmalı;
 * kimliği değişince (ör. yeni arama) eski sonuçlar gösterilmez.
 */
export function useSayfaliListe<T extends { id: string }>(getir: (no: number) => Promise<SayfaYaniti<T>>) {
  const [veri, setVeri] = useState<(SayfaYaniti<T> & { kaynak: typeof getir }) | null>(null);
  const [sorun, setSorun] = useState<{ kaynak: typeof getir; mesaj: string; ek?: boolean } | null>(null);
  const [ekYukleniyor, setEkYukleniyor] = useState(false);
  const nesil = useRef(0);
  const surenEk = useRef<number | null>(null);

  const guncel = veri?.kaynak === getir ? veri : null;

  /** İlk sayfadan yeniden yükler. */
  const yenile = useCallback(async () => {
    const n = ++nesil.current;
    setSorun(null);
    setEkYukleniyor(false);
    try {
      const r = await getir(1);
      if (n === nesil.current) setVeri({ ...r, kaynak: getir });
    } catch (e) {
      if (n === nesil.current) setSorun({ kaynak: getir, mesaj: errorMessage(e) });
    }
  }, [getir]);

  async function devami() {
    const n = nesil.current;
    if (!guncel || guncel.page >= guncel.pages || surenEk.current === n) return;
    surenEk.current = n;
    setEkYukleniyor(true);
    setSorun(null);
    try {
      const r = await getir(guncel.page + 1);
      if (n === nesil.current) setVeri({ ...r, items: birlestir(guncel.items, r.items), kaynak: getir });
    } catch (e) {
      if (n === nesil.current) setSorun({ kaynak: getir, mesaj: errorMessage(e), ek: true });
    } finally {
      if (surenEk.current === n) surenEk.current = null;
      if (n === nesil.current) setEkYukleniyor(false);
    }
  }

  return {
    liste: guncel?.items ?? null,
    toplam: guncel?.total,
    hata: sorun?.kaynak === getir ? sorun.mesaj : "",
    ekYukleniyor,
    yenile,
    devami,
    /** Hangi istek başarısız olduysa onu yineler. */
    tekrarDene: () => void (sorun?.ek ? devami() : yenile())
  };
}

/** Listenin altı: yükleniyor göstergesi ya da "devamı yüklenemedi". */
export function ListeSonu({ yukleniyor, hata, onTekrar }: { yukleniyor: boolean; hata: string; onTekrar: () => void }) {
  if (yukleniyor) return <Yukleniyor />;
  if (!hata) return null;
  return (
    <View style={{ gap: bosluk.s }}>
      <Uyari ton="kotu">{hata}</Uyari>
      <Buton baslik="Tekrar dene" tur="ikincil" onPress={onTekrar} />
    </View>
  );
}
