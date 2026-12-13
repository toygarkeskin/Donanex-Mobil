import { createContext, type ComponentRef, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle
} from "react-native";

/**
 * Kaydırınca belirme animasyonu.
 *
 * Bir ekran, kaydırılabilir alanını `KaydirmaSaglayici` ile sarar ve
 * `useScrollReveal().onScroll`'u ScrollView'a bağlar. İçindeki `Reveal` öğeleri
 * ekranın görünür bölgesine girene kadar gizli bekler, girince bir kez
 * hafifçe yukarı kayarak belirir. Sağlayıcı yoksa (kaydırma izlemeyen
 * ekranlar) öğe açılışta belirir.
 *
 * Maliyet: kaydırma olayı yalnızca henüz belirmemiş öğelere haber verir; her
 * biri konumunu tek ölçümle sorar. Belirdikten sonra öğe aboneliğini bırakır.
 * Animasyon yalnızca opacity ve transform kullanır, native sürücüde çalışır.
 * Sistemde "hareketi azalt" açıksa animasyon yok, içerik doğrudan görünür.
 */
export class ScrollState {
  private aboneler = new Set<() => void>();
  abone(fn: () => void) {
    this.aboneler.add(fn);
    return () => {
      this.aboneler.delete(fn);
    };
  }
  haberVer() {
    this.aboneler.forEach((fn) => fn());
  }
}

const Baglam = createContext<ScrollState | null>(null);
export const ScrollRevealProvider = Baglam.Provider;

/** Ekranın kaydırma durumu ve ScrollView'a verilecek `onScroll`. */
export function useScrollReveal() {
  const [durum] = useState(() => new ScrollState());
  const onScroll = useCallback(
    (_e: NativeSyntheticEvent<NativeScrollEvent>) => {
      durum.haberVer();
    },
    [durum]
  );
  return { durum, onScroll };
}

export function Reveal({ children, sira = 0, style }: { children: ReactNode; sira?: number; style?: StyleProp<ViewStyle> }) {
  const kaydirma = useContext(Baglam);
  const { height } = useWindowDimensions();
  const [deger] = useState(() => new Animated.Value(0));
  const kap = useRef<ComponentRef<typeof Animated.View>>(null);
  const oynadi = useRef(false);

  const oyna = useCallback(() => {
    if (oynadi.current) return;
    oynadi.current = true;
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
        useNativeDriver: true
      }).start();
    });
  }, [deger, sira]);

  const kontrol = useCallback(() => {
    if (oynadi.current) return;
    const dugum = kap.current;
    if (!dugum) return;
    // Ölçüm hiç dönmezse (nadir platform farkı) içerik gizli kalmasın.
    const emniyet = setTimeout(oyna, 1200);
    dugum.measureInWindow((_x, y) => {
      clearTimeout(emniyet);
      // Üstü ekranın alt kenarının biraz yukarısına gelmişse (ya da çoktan
      // geçilmişse) görünür say.
      if (y < height * 0.92) oyna();
    });
  }, [height, oyna]);

  useEffect(() => {
    if (!kaydirma) {
      oyna();
      return;
    }
    return kaydirma.abone(kontrol);
  }, [kaydirma, kontrol, oyna]);

  useEffect(() => () => deger.stopAnimation(), [deger]);

  return (
    <Animated.View
      ref={kap}
      collapsable={false}
      onLayout={kaydirma ? kontrol : undefined}
      style={[style, { opacity: deger, transform: [{ translateY: deger.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }] }]}
    >
      {children}
    </Animated.View>
  );
}
