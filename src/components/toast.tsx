import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { radius, colors } from "@/theme";

/*
 * Kısa bilgi mesajı (web'deki toast'ın karşılığı). Ekranın altında 3 saniye
 * görünüp kayboluyor; ekran okuyucuya "polite" olarak duyuruluyor.
 */
type Tur = "basari" | "hata" | "bilgi";
/** Yerel animasyon sürücüsü telefonda var, web önizlemesinde yok (orada uyarı basıyordu). */
const YEREL_SURUCU = Platform.OS !== "web";
const Baglam = createContext<(mesaj: string, tur?: Tur) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [mesaj, setMesaj] = useState<{ metin: string; tur: Tur } | null>(null);
  const [opaklik] = useState(() => new Animated.Value(0));
  const zaman = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alt = useSafeAreaInsets().bottom;

  const goster = useCallback(
    (metin: string, tur: Tur = "bilgi") => {
      if (zaman.current) clearTimeout(zaman.current);
      setMesaj({ metin, tur });
      // accessibilityLiveRegion yalnızca Android'de; VoiceOver için ayrıca duyurulur.
      if (Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(metin);
      Animated.timing(opaklik, { toValue: 1, duration: 150, useNativeDriver: YEREL_SURUCU }).start();
      zaman.current = setTimeout(() => {
        Animated.timing(opaklik, { toValue: 0, duration: 200, useNativeDriver: YEREL_SURUCU }).start(({ finished }) => {
          // Kaybolurken yeni mesaj geldiyse o silinmez.
          if (finished) setMesaj(null);
        });
      }, 3200);
    },
    [opaklik]
  );

  const ikon = mesaj?.tur === "basari" ? "checkmark-circle" : mesaj?.tur === "hata" ? "alert-circle" : "information-circle";
  const arka = mesaj?.tur === "hata" ? colors.kirmizi : mesaj?.tur === "basari" ? colors.yesil : colors.gece;

  return (
    <Baglam.Provider value={goster}>
      {children}
      {mesaj ? (
        <Animated.View pointerEvents="none" style={[st.kap, { bottom: alt + 96, opacity: opaklik }]}>
          <View style={[st.kutu, { backgroundColor: arka }]} accessibilityLiveRegion="polite" accessibilityRole="alert">
            <Ionicons name={ikon} size={18} color={colors.beyaz} />
            <Text style={st.yazi}>{mesaj.metin}</Text>
          </View>
        </Animated.View>
      ) : null}
    </Baglam.Provider>
  );
}

export const useToast = () => useContext(Baglam);

const st = StyleSheet.create({
  kap: { position: "absolute", left: 16, right: 16, alignItems: "center" },
  kutu: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radius.l,
    maxWidth: 480
  },
  yazi: { color: colors.beyaz, fontSize: 14, fontWeight: "500", flexShrink: 1 }
});
