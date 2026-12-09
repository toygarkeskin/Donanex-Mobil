import { useEffect, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, type StyleProp, type ViewStyle } from "react-native";

/**
 * Bölüm belirme animasyonu: içerik hafifçe yukarı kayarak ve soluktan netliğe
 * gelerek görünür. Sıra verilirse öğeler kademeli açılır (en çok 8).
 *
 * Yalnızca opacity ve transform kullanır, native sürücüde çalışır (JS iş
 * parçacığını yormaz). Sürekli çalışan bir şey yok: animasyon bir kez oynar.
 * Sistemde "hareketi azalt" açıksa animasyon yok, içerik doğrudan görünür.
 */
export function Belir({ children, sira = 0, style }: { children: ReactNode; sira?: number; style?: StyleProp<ViewStyle> }) {
  const [deger] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let iptal = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((azalt) => {
      if (iptal) return;
      if (azalt) {
        deger.setValue(1);
        return;
      }
      Animated.timing(deger, {
        toValue: 1,
        duration: 600,
        delay: Math.min(sira, 8) * 70,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      }).start();
    });
    return () => {
      iptal = true;
      deger.stopAnimation();
    };
  }, [deger, sira]);

  return (
    <Animated.View style={[style, { opacity: deger, transform: [{ translateY: deger.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}
