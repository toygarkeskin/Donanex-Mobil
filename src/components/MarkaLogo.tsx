import { StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { resim } from "@/lib/sunucu";
import { kose, renk } from "@/tema";

/** Marka işareti: logo varsa logo, yoksa adın ilk iki harfi (web'deki BrandAvatar ile aynı kural). */
export function MarkaLogo({ ad, logoUrl, boyut = 56 }: { ad: string; logoUrl?: string | null; boyut?: number }) {
  const parcalar = ad.trim().split(/s+/);
  // Yabancı marka adı: Türkçe büyük harf ("Kİ") değil, düz büyük harf.
  const harfler = (parcalar.length > 1 ? parcalar[0][0] + parcalar[1][0] : ad.slice(0, 2)).toUpperCase();
  return (
    <View style={[st.kutu, { width: boyut, height: boyut }, logoUrl ? st.logolu : null]}>
      {logoUrl ? (
        <Image source={resim(logoUrl)} style={{ width: "100%", height: "100%" }} contentFit="contain" accessibilityLabel={ad} />
      ) : (
        <Text style={st.harf}>{harfler}</Text>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  kutu: { borderRadius: kose.m, backgroundColor: renk.marka50, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  logolu: { backgroundColor: renk.beyaz, borderWidth: 1, borderColor: renk.murekkep100, padding: 8 },
  harf: { fontSize: 18, fontWeight: "800", color: renk.marka700 }
});
