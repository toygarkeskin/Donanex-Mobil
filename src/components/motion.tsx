import { useEffect, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle
} from "react-native";
import { Glass } from "@/components/glass";
import { floatingShadow } from "@/theme";

/** Yerel animasyon sürücüsü telefonda var, web önizlemesinde yok. */
export const NATIVE_DRIVER = Platform.OS !== "web";

/** Sistemde "hareketi azalt" açık mı? Açıksa animasyonlar anında biter. */
export function useReducedMotion() {
  const [azalt, setAzalt] = useState(false);
  useEffect(() => {
    let acik = true;
    void AccessibilityInfo.isReduceMotionEnabled()?.then((d) => acik && setAzalt(d));
    const abonelik = AccessibilityInfo.addEventListener("reduceMotionChanged", setAzalt);
    return () => {
      acik = false;
      abonelik?.remove();
    };
  }, []);
  return azalt;
}

/** Değeri yaylanarak hedefe götürür ("hareketi azalt" açıksa doğrudan koyar). */
export function springTo(deger: Animated.Value, hedef: number, azalt: boolean, bounciness = 4) {
  if (azalt) deger.setValue(hedef);
  else Animated.spring(deger, { toValue: hedef, speed: 16, bounciness, useNativeDriver: NATIVE_DRIVER }).start();
}

const HareketliPressable = Animated.createAnimatedComponent(Pressable);

/** Basınca hafifçe küçülen, bırakınca yaylanan dokunma alanı. */
export function PressScale({
  style,
  oran = 0.97,
  onPressIn,
  onPressOut,
  ...rest
}: Omit<PressableProps, "style"> & { style?: StyleProp<ViewStyle>; oran?: number }) {
  const [olcek] = useState(() => new Animated.Value(1));
  const azalt = useReducedMotion();
  return (
    <HareketliPressable
      {...rest}
      onPressIn={(e) => {
        springTo(olcek, oran, azalt, 0);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        springTo(olcek, 1, azalt, 10);
        onPressOut?.(e);
      }}
      style={[style, { transform: [{ scale: olcek }] }]}
    />
  );
}

/** Açılınca alttan kayarak gelen panel (Modal içinde kullanılır). */
export function SlideUp({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [deger] = useState(() => new Animated.Value(0));
  const azalt = useReducedMotion();
  useEffect(() => springTo(deger, 1, azalt, 2), [deger, azalt]);
  return (
    <Animated.View
      accessibilityViewIsModal
      style={[style, { transform: [{ translateY: deger.interpolate({ inputRange: [0, 1], outputRange: [320, 0] }) }] }]}
    >
      {children}
    </Animated.View>
  );
}

/** Ekranın altında duran yuvarlak işlem çubuğu; `gorunur` değişince kayarak gelir ya da gider. */
export function FloatingBar({ gorunur = true, alt, children }: { gorunur?: boolean; alt: number; children: ReactNode }) {
  const [deger] = useState(() => new Animated.Value(gorunur ? 1 : 0));
  const azalt = useReducedMotion();
  useEffect(() => springTo(deger, gorunur ? 1 : 0, azalt, gorunur ? 7 : 0), [deger, gorunur, azalt]);
  return (
    <Animated.View
      testID="floating-bar"
      pointerEvents={gorunur ? "auto" : "none"}
      accessibilityElementsHidden={!gorunur}
      importantForAccessibility={gorunur ? "auto" : "no-hide-descendants"}
      aria-hidden={!gorunur}
      style={[
        st.cubuk,
        {
          bottom: alt,
          transform: [{ translateY: deger.interpolate({ inputRange: [0, 1], outputRange: [150, 0] }) }]
        }
      ]}
    >
      <Glass yaricap={32} />
      {children}
    </Animated.View>
  );
}

const st = StyleSheet.create({
  cubuk: {
    position: "absolute",
    left: 12,
    right: 12,
    minHeight: 64,
    borderRadius: 32,
    padding: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...floatingShadow
  }
});
