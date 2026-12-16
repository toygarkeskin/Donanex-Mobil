import { StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { imageSource } from "@/lib/server";
import { radius, colors } from "@/theme";

/** Marka işareti: logo varsa logo, yoksa adın ilk iki harfi (web'deki BrandAvatar ile aynı kural). */
export function BrandLogo({ ad, logoUrl, boyut = 56 }: { ad: string; logoUrl?: string | null; boyut?: number }) {
  const parcalar = ad.trim().split(/\s+/);
  // Yabancı marka adı: Türkçe büyük harf ("Kİ") değil, düz büyük harf.
  const harfler = (parcalar.length > 1 ? parcalar[0][0] + parcalar[1][0] : ad.slice(0, 2)).toUpperCase();
  return (
    <View style={[st.kutu, { width: boyut, height: boyut }, logoUrl ? st.logolu : null]}>
      {logoUrl ? (
        <Image source={imageSource(logoUrl)} style={{ width: "100%", height: "100%" }} contentFit="contain" accessibilityLabel={ad} />
      ) : (
        <Text style={st.harf}>{harfler}</Text>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  kutu: { borderRadius: radius.m, backgroundColor: colors.marka50, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  logolu: { backgroundColor: colors.beyaz, borderWidth: 1, borderColor: colors.murekkep100, padding: 8 },
  harf: { fontSize: 18, fontWeight: "600", color: colors.marka700 }
});
