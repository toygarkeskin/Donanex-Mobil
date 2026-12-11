import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { Buton } from "./Ui";
import { useMesaj } from "./Mesaj";
import { bosluk, kose, renk } from "@/tema";

/**
 * Etiketli, kopyalanabilir değer (sipariş numarası, takip kodu). Web'deki
 * `KopyaliDeger` ile aynı: değer olduğu gibi gösterilir ve kopyalanır,
 * kesilmez ya da değiştirilmez.
 */
export function KopyaliDeger({
  etiket,
  deger,
  dugme = "Kopyala",
  hata = "Kodu basılı tutup kopyalayabilirsiniz.",
}: {
  etiket: string;
  deger: string;
  dugme?: string;
  hata?: string;
}) {
  const mesaj = useMesaj();
  const [kopyalandi, setKopyalandi] = useState(false);
  const zaman = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (zaman.current) clearTimeout(zaman.current);
    },
    [],
  );

  async function kopyala() {
    try {
      // Takip kodu hassas: Android'de pano önizlemesinde gizlenir.
      await Clipboard.setStringAsync(deger, {
        android: { isSensitive: true },
      });
      setKopyalandi(true);
      if (zaman.current) clearTimeout(zaman.current);
      zaman.current = setTimeout(() => setKopyalandi(false), 2500);
    } catch {
      mesaj(hata, "bilgi");
    }
  }

  return (
    <View style={{ gap: bosluk.xs }}>
      <Text style={st.etiket}>{etiket}</Text>
      <Text selectable style={st.deger}>
        {deger}
      </Text>
      <Buton
        baslik={kopyalandi ? "Kopyalandı" : dugme}
        tur="ikincil"
        kucuk
        ikon={kopyalandi ? "checkmark" : "copy-outline"}
        onPress={kopyala}
      />
    </View>
  );
}

const st = StyleSheet.create({
  etiket: {
    fontSize: 12,
    fontWeight: "700",
    color: renk.murekkep500,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  deger: {
    fontFamily: "monospace",
    fontSize: 13,
    backgroundColor: renk.murekkep100,
    borderRadius: kose.s,
    padding: bosluk.m,
    color: renk.murekkep900,
  },
});
