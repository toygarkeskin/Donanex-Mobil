import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { Button } from "@/components/ui";
import { useToast } from "@/components/toast";
import { spacing, radius, colors } from "@/theme";

/**
 * Etiketli, kopyalanabilir değer (sipariş numarası, takip kodu). Web'deki
 * `KopyaliDeger` ile aynı: değer olduğu gibi gösterilir ve kopyalanır,
 * kesilmez ya da değiştirilmez.
 */
export function CopyableValue({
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
  const mesaj = useToast();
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
    <View style={{ gap: spacing.xs }}>
      <Text style={st.etiket}>{etiket}</Text>
      <Text selectable style={st.deger}>
        {deger}
      </Text>
      <Button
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
    color: colors.murekkep500,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  deger: {
    fontFamily: "monospace",
    fontSize: 13,
    backgroundColor: colors.murekkep100,
    borderRadius: radius.s,
    padding: spacing.m,
    color: colors.murekkep900,
  },
});
