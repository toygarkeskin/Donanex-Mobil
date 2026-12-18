import { useEffect, useState } from "react";
import { AccessibilityInfo, Platform, StyleSheet, View } from "react-native";
import { BlurView } from "expo-blur";
import { colors } from "@/theme";

/**
 * Yüzen çubukların buzlu cam zemini; bulunduğu kutuyu doldurur, içerikten önce
 * konur. Android'de bulanıklık için bütün ekranların ayrıca sarılması gerekir;
 * orada neredeyse opak beyaz kullanılır ki yazılar okunaklı kalsın. iPhone'da
 * "Saydamlığı Azalt" açıksa zemin düz beyazdır.
 */
export function Glass({ yaricap }: { yaricap: number }) {
  const [opak, setOpak] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "ios") return;
    void AccessibilityInfo.isReduceTransparencyEnabled()?.then(setOpak);
    const abonelik = AccessibilityInfo.addEventListener("reduceTransparencyChanged", setOpak);
    return () => abonelik?.remove();
  }, []);

  const cam = Platform.OS !== "android" && !opak;
  const zemin = cam ? colors.beyaz + "1F" : opak ? colors.beyaz : colors.beyaz + "F2";
  return (
    <View pointerEvents="none" style={[st.dolgu, { borderRadius: yaricap, overflow: "hidden" }]}>
      {cam ? <BlurView intensity={100} tint="systemThinMaterialLight" style={[st.dolgu, { borderRadius: yaricap, overflow: "hidden" }]} /> : null}
      {/* Camın kenarındaki ışık çizgisi. */}
      <View style={[st.dolgu, st.kenar, { borderRadius: yaricap, backgroundColor: zemin }]} />
    </View>
  );
}

const st = StyleSheet.create({
  dolgu: { ...StyleSheet.absoluteFill },
  kenar: { borderWidth: 1, borderColor: colors.beyaz + "B3" }
});
