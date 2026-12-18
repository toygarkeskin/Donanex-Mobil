import { useMemo, useState, type ReactNode } from "react";
import {
  Animated,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle
} from "react-native";
import { NATIVE_DRIVER, useReducedMotion } from "@/components/motion";

type KaydirmaOlayi = NativeSyntheticEvent<NativeScrollEvent>;

/**
 * Kaydırma konumunu animasyon değerine bağlar. Değer telefonda doğrudan yerel
 * tarafta güncellenir; `dinle` yalnızca ek işler (başlık, sekme çubuğu) içindir
 * ve sabit bir fonksiyon olmalıdır (useCallback).
 */
export function useScrollValue(eksen: "x" | "y", dinle?: (e: KaydirmaOlayi) => void) {
  const [deger] = useState(() => new Animated.Value(0));
  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { [eksen]: deger } } }], {
        useNativeDriver: NATIVE_DRIVER,
        listener: dinle
      }),
    [deger, eksen, dinle]
  );
  return { deger, onScroll };
}

/**
 * Kaydırmayı izleyen bölüm: ekranın altından büyüyüp belirerek girer, üstten
 * hafifçe küçülüp solarak çıkar. Geri kaydırınca aynı hareket tersine oynar.
 * Konumunu kendisi ölçer; ızgara hücresi gibi iç içe öğelerde `konum` verilir.
 */
export function ScrollItem({
  kaydirma,
  konum,
  style,
  children
}: {
  kaydirma: Animated.Value;
  konum?: { y: number; boy: number };
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  // Sabit üst menü kadar eksik: öğe görünmeye başladığında hareket de başlasın.
  const pencere = Math.max(useWindowDimensions().height - 130, 420);
  const azalt = useReducedMotion();
  const [olcum, setOlcum] = useState<{ y: number; boy: number } | null>(null);
  const k = konum ?? olcum;

  let hareket = null;
  if (k && k.boy > 0 && !azalt) {
    const giris = k.y - pencere;
    const girisSonu = giris + 200;
    const cikisSonu = Math.max(k.y + k.boy, girisSonu + 2);
    const cikis = Math.max(cikisSonu - 150, girisSonu + 1);
    const ara = (outputRange: number[]) =>
      kaydirma.interpolate({ inputRange: [giris, girisSonu, cikis, cikisSonu], outputRange, extrapolate: "clamp" });
    hareket = {
      opacity: ara([0.15, 1, 1, 0.35]),
      transform: [{ translateY: ara([48, 0, 0, 0]) }, { scale: ara([0.9, 1, 1, 0.94]) }]
    };
  }
  return (
    <Animated.View
      onLayout={
        konum
          ? undefined
          : (e) => {
              const { y, height } = e.nativeEvent.layout;
              setOlcum((o) => (o && Math.abs(o.y - y) < 1 && Math.abs(o.boy - height) < 1 ? o : { y, boy: height }));
            }
      }
      style={[style, hareket]}
    >
      {children}
    </Animated.View>
  );
}

/** Sayfanın büyük başlığı: kaydırdıkça küçülüp solar, aşağı çekince hafifçe büyür. */
export function ScrollTitle({ kaydirma, style, children }: { kaydirma: Animated.Value; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const azalt = useReducedMotion();
  return (
    <Animated.View
      style={[
        style,
        { transformOrigin: "left center" },
        azalt
          ? null
          : {
              opacity: kaydirma.interpolate({ inputRange: [0, 110], outputRange: [1, 0], extrapolate: "clamp" }),
              transform: [
                { translateY: kaydirma.interpolate({ inputRange: [0, 110], outputRange: [0, 30], extrapolate: "clamp" }) },
                { scale: kaydirma.interpolate({ inputRange: [-120, 0, 110], outputRange: [1.08, 1, 0.88], extrapolate: "clamp" }) }
              ]
            }
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Ürün fotoğrafı: kaydırdıkça geride kalıp küçülür, aşağı çekince yakınlaşır. */
export function ScrollPhoto({ kaydirma, style, children }: { kaydirma: Animated.Value; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const azalt = useReducedMotion();
  return (
    <Animated.View
      style={[
        style,
        azalt
          ? null
          : {
              opacity: kaydirma.interpolate({ inputRange: [220, 480], outputRange: [1, 0.3], extrapolate: "clamp" }),
              transform: [
                { translateY: kaydirma.interpolate({ inputRange: [0, 480], outputRange: [0, 30], extrapolate: "clamp" }) },
                { scale: kaydirma.interpolate({ inputRange: [-160, 0, 480], outputRange: [1.14, 1, 0.82], extrapolate: "clamp" }) }
              ]
            }
      ]}
    >
      {children}
    </Animated.View>
  );
}
