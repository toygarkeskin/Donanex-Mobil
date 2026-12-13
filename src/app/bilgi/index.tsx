import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { INFO_ROUTES, INFO_PAGES, CONTACT } from "@/content/info-pages";
import { Card } from "@/components/ui";
import { spacing, radius, colors } from "@/theme";

/** Bilgilendirme sayfalarının listesi (web'de sayfa altındaki bağlantılar). */
export default function Bilgiler() {
  const router = useRouter();
  return (
    <ScrollView contentContainerStyle={{ padding: spacing.l, gap: spacing.l }}>
      <View style={st.grup}>
        {INFO_ROUTES.map((r) => {
          const sayfa = INFO_PAGES[r.anahtar];
          return (
            <Pressable
              key={r.anahtar}
              onPress={() => router.push(`/bilgi/${r.anahtar}`)}
              style={({ pressed }) => [st.satir, pressed && { backgroundColor: colors.murekkep50 }]}
              accessibilityRole="link"
            >
              <View style={{ flex: 1 }}>
                <Text style={st.baslik}>{sayfa.baslik}</Text>
                {sayfa.aciklama ? (
                  <Text style={st.alt} numberOfLines={1}>
                    {sayfa.aciklama}
                  </Text>
                ) : null}
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.murekkep300} />
            </Pressable>
          );
        })}
      </View>

      <Card style={{ gap: 4 }}>
        <Text style={st.baslik}>İletişim</Text>
        <Text style={st.alt}>{CONTACT.telefon}</Text>
        <Text style={st.alt}>{CONTACT.eposta}</Text>
        <Text style={st.alt}>{CONTACT.calismaSaatleri}</Text>
        <Text style={st.alt}>{CONTACT.adres}</Text>
      </Card>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  grup: { backgroundColor: colors.beyaz, borderRadius: radius.l, borderWidth: 1, borderColor: colors.murekkep100, overflow: "hidden" },
  satir: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.m,
    paddingHorizontal: spacing.l,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.murekkep100
  },
  baslik: { fontSize: 15, fontWeight: "700", color: colors.murekkep900 },
  alt: { fontSize: 13, color: colors.murekkep500, lineHeight: 19 }
});
