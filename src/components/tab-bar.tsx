import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Keyboard, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { PressScale, springTo, useReducedMotion } from "@/components/motion";
import { Glass } from "@/components/glass";
import { expandTabBar, useTabBarMinimized } from "@/components/tab-bar-state";
import { NewYearSnowCap } from "@/features/new-year/decorations";
import { colors, floatingShadow } from "@/theme";

const YUKSEKLIK = 64;
const IC_BOSLUK = 4;
const ARA = 8;

/** Çubuğun ekranın altına uzaklığı. Android'de sistem düğmelerinin üstünde kalmalı. */
function altBosluk(guvenliAlt: number) {
  return Platform.OS === "ios" ? Math.max(guvenliAlt - 12, 12) : guvenliAlt + 10;
}

/** Sekme ekranlarının altında yüzen çubuk için bırakılacak boşluk. */
export function useTabBarSpace() {
  return altBosluk(useSafeAreaInsets().bottom) + YUKSEKLIK + 12;
}

/** Sekme simgesi: seçilince ve rozet değişince kısa bir yaylanma yapar. */
function Simge({ secili, rozet, children }: { secili: boolean; rozet?: string | number; children: ReactNode }) {
  const [olcek] = useState(() => new Animated.Value(1));
  const azalt = useReducedMotion();
  const onceki = useRef({ secili, rozet });
  useEffect(() => {
    const o = onceki.current;
    const oyna = (secili && !o.secili) || (rozet !== undefined && rozet !== o.rozet);
    onceki.current = { secili, rozet };
    if (!oyna || azalt) return;
    olcek.setValue(0.8);
    springTo(olcek, 1, false, 16);
  }, [secili, rozet, azalt, olcek]);
  return (
    <Animated.View style={{ transform: [{ scale: olcek }] }}>
      {children}
      {rozet !== undefined ? (
        <View style={st.rozet}>
          <Text style={st.rozetYazi}>{rozet}</Text>
        </View>
      ) : null}
    </Animated.View>
  );
}

/**
 * Ekranın altında yüzen yuvarlak sekme çubuğu ve yanında ayrı arama düğmesi.
 * Seçili sekmenin arkasındaki kapsül yaylanarak yeni sekmeye kayar. Sayfa aşağı
 * kaydırılınca çubuk, seçili sekmenin simgesini gösteren küçük bir yuvarlağa iner;
 * yukarı kaydırınca ya da dokununca açılır.
 */
export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const router = useRouter();
  const alt = altBosluk(useSafeAreaInsets().bottom);
  const azalt = useReducedMotion();
  const [kapEn, setKapEn] = useState(0);
  const [klavye, setKlavye] = useState(false);
  const [okuyucu, setOkuyucu] = useState(false);
  const [konum] = useState(() => new Animated.Value(state.index));
  const [kuculme] = useState(() => new Animated.Value(0));
  // Ekran okuyucu açıkken bütün sekmeler hep erişilebilir kalsın.
  const kucuk = useTabBarMinimized() && !okuyucu;

  // Genişlik yerel sürücüde oynatılamadığı için bu iki değer JS tarafında.
  useEffect(() => {
    if (azalt) konum.setValue(state.index);
    else Animated.spring(konum, { toValue: state.index, speed: 16, bounciness: 6, useNativeDriver: false }).start();
    expandTabBar();
  }, [konum, state.index, azalt]);

  useEffect(() => {
    if (azalt) kuculme.setValue(kucuk ? 1 : 0);
    else Animated.spring(kuculme, { toValue: kucuk ? 1 : 0, speed: 14, bounciness: 5, useNativeDriver: false }).start();
  }, [kuculme, kucuk, azalt]);

  useEffect(() => {
    // Web önizlemesi ekran okuyucuyu her zaman açık bildiriyor.
    if (Platform.OS === "web") return;
    void AccessibilityInfo.isScreenReaderEnabled()?.then(setOkuyucu);
    const abonelik = AccessibilityInfo.addEventListener("screenReaderChanged", setOkuyucu);
    return () => abonelik?.remove();
  }, []);

  useEffect(() => {
    // Android'de klavye ekranı yukarı itiyor; çubuk yazı alanının üstüne binmesin.
    if (Platform.OS !== "android") return;
    const ac = Keyboard.addListener("keyboardDidShow", () => setKlavye(true));
    const kapat = Keyboard.addListener("keyboardDidHide", () => setKlavye(false));
    return () => {
      ac.remove();
      kapat.remove();
    };
  }, []);

  if (klavye) return null;

  const tamEn = Math.max(kapEn - YUKSEKLIK - ARA, YUKSEKLIK);
  const sekmeEni = (tamEn - IC_BOSLUK * 2) / state.routes.length;
  const acikken = kuculme.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: "clamp" });
  const olcek = kuculme.interpolate({ inputRange: [0, 1], outputRange: [1, 0.86] });
  // Küçülünce seçili simge yuvarlağın ortasına gelir.
  const ortala = YUKSEKLIK / 2 - IC_BOSLUK - (state.index + 0.5) * sekmeEni;

  return (
    <View style={[st.kap, { bottom: alt }]} pointerEvents="box-none" onLayout={(e) => setKapEn(e.nativeEvent.layout.width)}>
      {kapEn ? (
        <Animated.View
          style={[
            st.cubuk,
            {
              width: kuculme.interpolate({ inputRange: [0, 1], outputRange: [tamEn, YUKSEKLIK], extrapolateLeft: "clamp" }),
              transformOrigin: "left bottom",
              transform: [{ scale: olcek }]
            }
          ]}
        >
          <Glass yaricap={YUKSEKLIK / 2} />
          <NewYearSnowCap yaricap={YUKSEKLIK / 2} />
          <View style={st.kirp} accessibilityRole="tablist">
            <Animated.View
              style={[st.sira, { width: tamEn - IC_BOSLUK * 2, transform: [{ translateX: Animated.multiply(kuculme, ortala) }] }]}
            >
              <Animated.View
                style={[st.kapsul, { width: sekmeEni, opacity: acikken, transform: [{ translateX: Animated.multiply(konum, sekmeEni) }] }]}
              />
              {state.routes.map((route, i) => {
                const { options } = descriptors[route.key];
                const secili = state.index === i;
                const renk = secili ? colors.marka600 : colors.murekkep800;
                const baslik = options.title ?? route.name;
                const rozet = options.tabBarBadge;
                return (
                  <Pressable
                    key={route.key}
                    style={st.sekme}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: secili }}
                    accessibilityLabel={rozet !== undefined ? `${baslik}, ${rozet} ürün` : baslik}
                    onPress={() => {
                      if (kucuk) return expandTabBar();
                      const olay = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                      if (!secili && !olay.defaultPrevented) navigateToTab(route.key);
                    }}
                    onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
                  >
                    <Animated.View
                      style={
                        secili
                          ? { transform: [{ translateY: kuculme.interpolate({ inputRange: [0, 1], outputRange: [0, 8] }) }] }
                          : { opacity: acikken }
                      }
                    >
                      <Simge secili={secili} rozet={rozet}>
                        {options.tabBarIcon?.({ focused: secili, color: renk, size: 24 })}
                      </Simge>
                    </Animated.View>
                    <Animated.Text style={[st.yazi, { color: renk, opacity: acikken }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                      {baslik}
                    </Animated.Text>
                  </Pressable>
                );
              })}
            </Animated.View>
          </View>
        </Animated.View>
      ) : null}
      <Animated.View style={[st.araKap, { transformOrigin: "right bottom", transform: [{ scale: olcek }] }]}>
        <PressScale
          oran={0.9}
          style={st.ara}
          // Boş kategori: arama bütün ürünlerde. Zaman damgası: yeniden basınca da arama kutusuna geçilsin.
          onPress={() => router.navigate(`/urunler?kategori=&ara=${Date.now()}`)}
          accessibilityRole="button"
          accessibilityLabel="Ürün ara"
        >
          <Glass yaricap={YUKSEKLIK / 2} />
          <NewYearSnowCap yaricap={YUKSEKLIK / 2} />
          <Ionicons name="search" size={25} color={colors.murekkep800} />
        </PressScale>
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  kap: { position: "absolute", left: 14, right: 14, height: YUKSEKLIK },
  cubuk: { position: "absolute", left: 0, bottom: 0, height: YUKSEKLIK, borderRadius: YUKSEKLIK / 2, ...floatingShadow },
  kirp: { flex: 1, borderRadius: YUKSEKLIK / 2, overflow: "hidden" },
  sira: { position: "absolute", left: IC_BOSLUK, top: IC_BOSLUK, bottom: IC_BOSLUK, flexDirection: "row" },
  kapsul: { position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: YUKSEKLIK / 2, backgroundColor: colors.murekkep900 + "14" },
  sekme: { flex: 1, alignItems: "center", justifyContent: "center", gap: 2 },
  yazi: { fontSize: 10.5, fontWeight: "600", letterSpacing: -0.1 },
  rozet: {
    position: "absolute",
    top: -5,
    left: 14,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.kirmizi,
    alignItems: "center",
    justifyContent: "center"
  },
  rozetYazi: { color: colors.beyaz, fontSize: 11, fontWeight: "700" },
  araKap: { position: "absolute", right: 0, bottom: 0 },
  ara: {
    width: YUKSEKLIK,
    height: YUKSEKLIK,
    borderRadius: YUKSEKLIK / 2,
    alignItems: "center",
    justifyContent: "center",
    ...floatingShadow
  }
});
