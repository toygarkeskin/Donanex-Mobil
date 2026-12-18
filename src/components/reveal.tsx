import { useEffect, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, type StyleProp, type ViewStyle } from "react-native";
import { NATIVE_DRIVER } from "@/components/motion";

/**
 * Sayfa açılınca sırayla, hafifçe yukarı kayarak belirme. Sistemde "hareketi
 * azalt" açıksa içerik doğrudan görünür. Kaydırmaya bağlı hareketler
 * `scroll-motion.tsx` içinde.
 */
export function Reveal({ children, sira = 0, style }: { children: ReactNode; sira?: number; style?: StyleProp<ViewStyle> }) {
  const [deger] = useState(() => new Animated.Value(0));

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then((azalt) => {
      if (azalt) {
        deger.setValue(1);
        return;
      }
      Animated.timing(deger, {
        toValue: 1,
        duration: 600,
        delay: Math.min(sira, 8) * 70,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER
      }).start();
    });
    return () => deger.stopAnimation();
  }, [deger, sira]);

  return (
    <Animated.View
      style={[style, { opacity: deger, transform: [{ translateY: deger.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }] }]}
    >
      {children}
    </Animated.View>
  );
}
