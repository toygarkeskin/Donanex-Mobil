import { forwardRef, type ComponentRef, type ReactNode } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type ViewStyle
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PressScale } from "@/components/motion";
import { spacing, radius, colors } from "@/theme";
import type { Tone } from "@/lib/format";

type ButonTuru = "birincil" | "ikincil" | "hayalet" | "tehlike";

export function Button({
  baslik,
  tur = "birincil",
  yukleniyor,
  ikon,
  kucuk,
  style,
  disabled,
  ...rest
}: Omit<PressableProps, "style"> & {
  baslik: string;
  tur?: ButonTuru;
  yukleniyor?: boolean;
  ikon?: keyof typeof Ionicons.glyphMap;
  kucuk?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const kapali = disabled || yukleniyor;
  const yaziRengi = tur === "birincil" || tur === "tehlike" ? colors.beyaz : tur === "ikincil" ? colors.marka600 : colors.marka600;
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityState={{ disabled: !!kapali, busy: !!yukleniyor }}
      disabled={kapali}
      style={[
        commonStyles.buton,
        kucuk && commonStyles.butonKucuk,
        tur === "birincil" && { backgroundColor: colors.marka600 },
        tur === "tehlike" && { backgroundColor: colors.kirmizi },
        tur === "ikincil" && { backgroundColor: colors.marka50 },
        tur === "hayalet" && { backgroundColor: "transparent" },
        kapali && { opacity: 0.5 },
        style
      ]}
      {...rest}
    >
      {yukleniyor ? (
        <ActivityIndicator color={yaziRengi} size="small" />
      ) : (
        <>
          {ikon ? <Ionicons name={ikon} size={kucuk ? 15 : 18} color={yaziRengi} /> : null}
          <Text style={[commonStyles.butonYazi, kucuk && { fontSize: 13 }, { color: yaziRengi }]}>{baslik}</Text>
        </>
      )}
    </PressScale>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[commonStyles.kart, style]}>{children}</View>;
}

const TONLAR: Record<Tone, { arka: string; yazi: string }> = {
  iyi: { arka: colors.yesilAcik, yazi: colors.yesil },
  bilgi: { arka: colors.marka50, yazi: colors.marka700 },
  uyari: { arka: colors.amberAcik, yazi: "#92400e" },
  kotu: { arka: colors.kirmiziAcik, yazi: colors.kirmizi }
};

export function Badge({ etiket, ton = "bilgi" }: { etiket: string; ton?: Tone }) {
  return (
    <View style={[commonStyles.rozet, { backgroundColor: TONLAR[ton].arka }]}>
      <Text style={[commonStyles.rozetYazi, { color: TONLAR[ton].yazi }]}>{etiket}</Text>
    </View>
  );
}

export function Notice({ children, ton = "uyari" }: { children: ReactNode; ton?: Tone }) {
  return (
    <View
      style={[commonStyles.uyari, { backgroundColor: TONLAR[ton].arka }]}
      accessibilityRole={ton === "kotu" ? "alert" : undefined}
      accessibilityLiveRegion={ton === "kotu" ? "polite" : "none"}
    >
      <Text style={{ color: TONLAR[ton].yazi, fontSize: 14, lineHeight: 20 }}>{children}</Text>
    </View>
  );
}

/** Donanex'in imzası: logodaki çipin üç pini, başlıkların solunda. */
export function Pins() {
  return (
    <View style={{ gap: 2.5 }} accessibilityElementsHidden>
      <View style={commonStyles.pin} />
      <View style={commonStyles.pin} />
      <View style={commonStyles.pin} />
    </View>
  );
}

/** İki tonlu bölüm başlığı: "Son gelenler. Rafta yeni." */
export function SectionHeader({ baslik, ek, sag }: { baslik: string; ek?: string; sag?: ReactNode }) {
  return (
    <View style={commonStyles.bolumBaslik}>
      <Text style={commonStyles.bolumBaslikYazi} accessibilityRole="header">
        {baslik}
        {ek ? <Text style={{ color: colors.murekkep500 }}> {ek}</Text> : null}
      </Text>
      {sag}
    </View>
  );
}

export function EmptyState({
  ikon = "cube-outline",
  baslik,
  aciklama,
  children
}: {
  ikon?: keyof typeof Ionicons.glyphMap;
  baslik: string;
  aciklama?: string;
  children?: ReactNode;
}) {
  return (
    <View style={commonStyles.bos}>
      <View style={commonStyles.bosIkon}>
        <Ionicons name={ikon} size={28} color={colors.marka600} />
      </View>
      <Text style={commonStyles.bosBaslik}>{baslik}</Text>
      {aciklama ? <Text style={commonStyles.bosAciklama}>{aciklama}</Text> : null}
      {children ? <View style={{ marginTop: spacing.l, alignSelf: "stretch" }}>{children}</View> : null}
    </View>
  );
}

/** Ekran verisi yüklenemediğinde (ağ/sunucu hatası): neden + "Tekrar dene". */
export function LoadError({
  baslik = "Yüklenemedi",
  mesaj,
  onTekrar
}: {
  baslik?: string;
  mesaj?: string;
  onTekrar: () => void;
}) {
  return (
    <EmptyState ikon="cloud-offline-outline" baslik={baslik} aciklama={mesaj || "Bağlantınızı kontrol edip tekrar deneyin."}>
      <Button baslik="Tekrar dene" onPress={onTekrar} />
    </EmptyState>
  );
}

export function Loading({ yazi }: { yazi?: string }) {
  return (
    <View style={commonStyles.yukleniyor}>
      <ActivityIndicator color={colors.marka600} />
      {yazi ? <Text style={{ color: colors.murekkep500, marginTop: 8 }}>{yazi}</Text> : null}
    </View>
  );
}

export const Field = forwardRef<ComponentRef<typeof TextInput>, TextInputProps & { etiket: string; ipucu?: string }>(function Alan(
  { etiket, ipucu, style, ...rest },
  ref
) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={commonStyles.etiket}>{etiket}</Text>
      <TextInput
        ref={ref}
        placeholderTextColor={colors.murekkep400}
        accessibilityLabel={etiket}
        accessibilityHint={ipucu}
        style={[commonStyles.alan, rest.multiline && { minHeight: 96, textAlignVertical: "top" }, style]}
        {...rest}
      />
      {ipucu ? <Text style={commonStyles.ipucu}>{ipucu}</Text> : null}
    </View>
  );
});

export const commonStyles = StyleSheet.create({
  buton: {
    minHeight: 50,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.tam,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8
  },
  butonKucuk: { minHeight: 36, paddingHorizontal: spacing.l, borderRadius: radius.tam },
  butonYazi: { fontSize: 16, fontWeight: "600" },
  pin: { width: 6, height: 4, borderRadius: 1, backgroundColor: colors.marka600 },
  kart: {
    backgroundColor: colors.beyaz,
    borderRadius: radius.xl,
    padding: 20
  },
  rozet: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.tam },
  rozetYazi: { fontSize: 11, fontWeight: "700" },
  uyari: { borderRadius: radius.l, padding: spacing.l },
  bolumBaslik: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.m,
    paddingHorizontal: spacing.l
  },
  bolumBaslikYazi: { fontSize: 24, fontWeight: "700", letterSpacing: -0.7, lineHeight: 29, color: colors.murekkep900, flexShrink: 1 },
  bos: { alignItems: "center", padding: spacing.xl, gap: 6 },
  bosIkon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.marka50,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8
  },
  bosBaslik: { fontSize: 22, fontWeight: "700", letterSpacing: -0.5, color: colors.murekkep900, textAlign: "center" },
  bosAciklama: { fontSize: 16, color: colors.murekkep500, textAlign: "center", lineHeight: 22 },
  yukleniyor: { padding: spacing.xxl, alignItems: "center", justifyContent: "center" },
  etiket: { fontSize: 13, fontWeight: "600", color: colors.murekkep700 },
  ipucu: { fontSize: 12, color: colors.murekkep500 },
  alan: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: colors.murekkep200,
    borderRadius: radius.m,
    paddingHorizontal: spacing.m,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.murekkep900,
    backgroundColor: colors.beyaz
  }
});
