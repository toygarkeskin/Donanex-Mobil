import { useCallback, useEffect, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { NATIVE_DRIVER } from "@/components/motion";
import { useNewYear } from "@/features/new-year/new-year";
import { colors, newYearColors, radius, spacing } from "@/theme";

/*
 * Yılbaşı süsleri. Hepsi mevcut ekranların üstüne eklenir; ayar kapalıyken
 * hiçbiri çizilmez. Süsler dokunmayı engellemez ve ekran okuyucuya okunmaz;
 * yalnızca kutlama şeridi okunur.
 */
const SUS = {
  pointerEvents: "none",
  accessibilityElementsHidden: true,
  importantForAccessibility: "no-hide-descendants",
  "aria-hidden": true
} as const;

/* ------------------------------------------------------------ yağan kar */

/** Yatay konum (0-1), dikey konum (0-1), çap. Sabit: her açılışta aynı, rastgele yığılma yok. */
const KATMANLAR: { sureMs: number; salinim: number; taneler: [number, number, number][] }[] = [
  { sureMs: 26_000, salinim: 10, taneler: [[0.06, 0.1, 3], [0.24, 0.62, 3], [0.41, 0.3, 3], [0.58, 0.86, 3], [0.77, 0.48, 3], [0.93, 0.18, 3]] },
  { sureMs: 18_000, salinim: 16, taneler: [[0.14, 0.42, 5], [0.33, 0.9, 4], [0.52, 0.12, 5], [0.7, 0.7, 4], [0.87, 0.34, 5]] },
  { sureMs: 12_000, salinim: 22, taneler: [[0.03, 0.76, 6], [0.29, 0.2, 7], [0.63, 0.54, 6], [0.96, 0.92, 7]] }
];

/**
 * Bir kar katmanı. Taneler tek tek değil katman olarak kayar: üst üste iki eş
 * kopya bir ekran boyu inip başa döner, böylece bütün kar üç animasyonla çizilir.
 */
function KarKatmani({ katman, boy }: { katman: (typeof KATMANLAR)[number]; boy: number }) {
  const [ilerleme] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const dongu = Animated.loop(
      Animated.timing(ilerleme, { toValue: 1, duration: katman.sureMs, easing: Easing.linear, useNativeDriver: NATIVE_DRIVER })
    );
    dongu.start();
    return () => dongu.stop();
  }, [ilerleme, katman.sureMs]);

  const s = katman.salinim;
  return (
    <Animated.View
      style={[
        st.katman,
        {
          height: boy * 2,
          top: -boy,
          transform: [
            { translateY: ilerleme.interpolate({ inputRange: [0, 1], outputRange: [0, boy] }) },
            { translateX: ilerleme.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, s, 0, -s, 0] }) }
          ]
        }
      ]}
    >
      {[0, 1].flatMap((kopya) =>
        katman.taneler.map(([x, y, cap]) => (
          <View
            key={`${kopya}-${x}`}
            style={[st.tane, { left: `${x * 100}%`, top: (y + kopya) * boy, width: cap, height: cap, borderRadius: cap / 2 }]}
          />
        ))
      )}
    </Animated.View>
  );
}

/** Sekme ekranlarının üstüne yağan kar. Üstte başka sayfa açıkken durur. */
export function NewYearSnow() {
  const { ayar, hareketli } = useNewYear();
  const { height } = useWindowDimensions();
  const [onde, setOnde] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setOnde(true);
      return () => setOnde(false);
    }, [])
  );
  if (!ayar?.kar || !hareketli || !onde) return null;
  return (
    <View {...SUS} testID="new-year-snow" style={st.kar}>
      {KATMANLAR.map((k) => (
        // Ekran döndürülünce animasyon yeni boyla baştan kurulur.
        <KarKatmani key={`${k.sureMs}-${height}`} katman={k} boy={height} />
      ))}
    </View>
  );
}

/* ------------------------------------------------------ birikmiş kar */

const TUMSEKLER = [
  { en: 16, boy: 8 },
  { en: 22, boy: 12 },
  { en: 14, boy: 7 },
  { en: 26, boy: 10 },
  { en: 18, boy: 13 },
  { en: 20, boy: 8 }
];

/** Bir kutunun üst kenarında birikmiş kar; kutunun köşelerine göre kırpılır. */
export function NewYearSnowCap({ yaricap }: { yaricap: number }) {
  const { ayar } = useNewYear();
  const { width } = useWindowDimensions();
  if (!ayar) return null;
  const adet = Math.ceil(width / 18);
  return (
    <View {...SUS} testID="new-year-snow-cap" style={[st.birikinti, { borderRadius: yaricap }]}>
      {Array.from({ length: adet }, (_, i) => {
        const t = TUMSEKLER[i % TUMSEKLER.length];
        return <View key={i} style={[st.tumsek, { width: t.en, height: t.boy }]} />;
      })}
    </View>
  );
}

/* ------------------------------------------------------------ ışıklar */

const AMPUL_ARASI = 26;

/** Üst menünün altına asılı ışık dizisi. Yer kaplamaz: altındaki içerik kaymaz. */
export function NewYearLights() {
  const { ayar, hareketli } = useNewYear();
  const { width } = useWindowDimensions();
  const [parlaklik] = useState(() => new Animated.Value(1));
  const acik = ayar !== null;
  useEffect(() => {
    if (!acik || !hareketli) {
      parlaklik.setValue(1);
      return;
    }
    const adim = (toValue: number) =>
      Animated.timing(parlaklik, { toValue, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE_DRIVER });
    const dongu = Animated.loop(Animated.sequence([adim(0), adim(1)]));
    dongu.start();
    return () => dongu.stop();
  }, [acik, hareketli, parlaklik]);

  if (!acik) return null;
  const ampuller = Array.from({ length: Math.ceil(width / AMPUL_ARASI) }, (_, i) => i);
  // Komşu ampuller sırayla parlar: tek ve çift ampuller iki ayrı katmanda.
  const dizi = (tek: number) => (
    <Animated.View
      style={[
        st.ampulKatmani,
        { opacity: parlaklik.interpolate({ inputRange: [0, 1], outputRange: tek ? [1, 0.45] : [0.45, 1] }) },
        !hareketli && { opacity: 1 }
      ]}
    >
      {ampuller
        .filter((i) => i % 2 === tek)
        .map((i) => (
          <View
            key={i}
            style={[
              st.ampul,
              { left: i * AMPUL_ARASI + 9, top: tek ? 7 : 4, backgroundColor: newYearColors.isiklar[i % newYearColors.isiklar.length] }
            ]}
          />
        ))}
    </Animated.View>
  );
  return (
    <View {...SUS} testID="new-year-lights" style={st.isikKap}>
      {ampuller
        .filter((i) => i % 2 === 0)
        .map((i) => (
          <View key={i} style={[st.kablo, { left: i * AMPUL_ARASI - 13 }]} />
        ))}
      {dizi(0)}
      {dizi(1)}
    </View>
  );
}

/* -------------------------------------------------------------- şapka */

/** Logodaki çipin köşesinde duran şapka. */
export function NewYearHat() {
  const { ayar } = useNewYear();
  if (!ayar) return null;
  return (
    <View {...SUS} testID="new-year-hat" style={st.sapka}>
      <View style={st.sapkaKulah} />
      <View style={st.sapkaPonpon} />
      <View style={st.sapkaKenar} />
    </View>
  );
}

/* ---------------------------------------------------- kutlama şeridi */

/** Panelde yazılan kutlama mesajı ve süslerin hareketini durdurma düğmesi. */
export function NewYearBanner() {
  const { ayar, hareketli, hareketiDegistir } = useNewYear();
  if (!ayar) return null;
  const dugme = hareketli ? "Süsleri durdur" : "Süsleri oynat";
  return (
    <View testID="new-year-banner" style={st.serit}>
      <NewYearSnowCap yaricap={radius.l} />
      <View style={st.seritSira}>
        <Ionicons name="sparkles" size={20} color={newYearColors.altin} />
        <Text style={st.seritYazi}>{ayar.mesaj}</Text>
      </View>
      {hareketiDegistir ? (
        <Pressable onPress={hareketiDegistir} hitSlop={12} accessibilityRole="button" accessibilityLabel={dugme} style={st.seritDugme}>
          <Text style={st.seritDugmeYazi}>{dugme}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  kar: { ...StyleSheet.absoluteFill, overflow: "hidden" },
  katman: { position: "absolute", left: 0, right: 0 },
  // Uygulamanın zemini açık: saf beyaz tane görünmezdi, soluk buz mavisi hem açıkta hem kırmızıda seçilir.
  tane: { position: "absolute", backgroundColor: newYearColors.kar },
  birikinti: { ...StyleSheet.absoluteFill, overflow: "hidden", flexDirection: "row", alignItems: "flex-start" },
  tumsek: {
    marginRight: -2,
    backgroundColor: colors.beyaz,
    borderColor: newYearColors.karGolgesi,
    borderWidth: 1,
    borderTopWidth: 0,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10
  },
  // Yüksekliği 0: dizi içeriğin üstüne taşar, sayfa düzeni değişmez.
  isikKap: { height: 0, zIndex: 1 },
  kablo: {
    position: "absolute",
    top: -7,
    width: AMPUL_ARASI * 2,
    height: 13,
    borderBottomWidth: 1.5,
    borderColor: newYearColors.kablo,
    borderRadius: AMPUL_ARASI
  },
  ampulKatmani: { position: "absolute", left: 0, right: 0, top: 0, height: 20 },
  ampul: { position: "absolute", width: 7, height: 10, borderRadius: 4 },
  sapka: { position: "absolute", top: -9, right: -8, width: 26, height: 22, transform: [{ rotate: "24deg" }] },
  sapkaKulah: {
    position: "absolute",
    left: 4,
    top: 2,
    borderLeftWidth: 9,
    borderRightWidth: 9,
    borderBottomWidth: 14,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: newYearColors.kirmizi
  },
  sapkaPonpon: { position: "absolute", left: 10, top: -1, width: 7, height: 7, borderRadius: 4, backgroundColor: colors.beyaz, borderWidth: 0.5, borderColor: newYearColors.karGolgesi },
  sapkaKenar: { position: "absolute", left: 1, top: 14, width: 24, height: 6, borderRadius: 3, backgroundColor: colors.beyaz, borderWidth: 0.5, borderColor: newYearColors.karGolgesi },
  serit: {
    marginHorizontal: spacing.l,
    marginTop: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.l,
    paddingHorizontal: spacing.l,
    borderRadius: radius.l,
    backgroundColor: newYearColors.kirmizi,
    gap: spacing.s
  },
  seritSira: { flexDirection: "row", alignItems: "center", gap: spacing.m },
  seritYazi: { flex: 1, color: colors.beyaz, fontSize: 17, lineHeight: 23, fontWeight: "700", letterSpacing: -0.2 },
  seritDugme: { alignSelf: "flex-start", marginLeft: 32 },
  seritDugmeYazi: { color: colors.beyaz, fontSize: 13, textDecorationLine: "underline" }
});
