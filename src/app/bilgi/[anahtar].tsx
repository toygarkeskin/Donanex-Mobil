import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { INFO_PAGES, type InfoPage as BilgiIcerigi } from "@/content/info-pages";
import { api } from "@/lib/api";
import { parsePageContent } from "@/lib/page-content";
import { EmptyState, Notice } from "@/components/ui";
import { spacing, colors } from "@/theme";

/** Tek bilgilendirme sayfası; metin web'dekiyle aynı kaynaktan (bkz. content/info-pages). */
export default function BilgiSayfasi() {
  const { anahtar } = useLocalSearchParams<{ anahtar: string }>();
  const varsayilan = INFO_PAGES[anahtar];
  // Panelden yayınlanmış metin varsa o; yoksa (404/ağ hatası) koddaki varsayılan.
  const [yayinda, setYayinda] = useState<{ anahtar: string; sayfa: BilgiIcerigi } | null>(null);
  useEffect(() => {
    let iptal = false;
    api
      .get<{ title: string; description?: string | null; body: string }>(`/pages/${encodeURIComponent(anahtar)}`)
      .then((v) => {
        if (iptal || !v?.title) return;
        setYayinda({
          anahtar,
          sayfa: { baslik: v.title, aciklama: v.description ?? undefined, bolumler: parsePageContent(v.body), ornekMetin: false }
        });
      })
      .catch(() => {});
    return () => {
      iptal = true;
    };
  }, [anahtar]);
  const sayfa = yayinda?.anahtar === anahtar ? yayinda.sayfa : varsayilan;
  if (!sayfa) return <EmptyState ikon="information-circle-outline" baslik="Sayfa bulunamadı" />;

  return (
    <>
      <Stack.Screen options={{ title: sayfa.baslik }} />
      <ScrollView contentContainerStyle={{ padding: spacing.l, gap: spacing.l }}>
        <Text style={st.baslik} accessibilityRole="header">
          {sayfa.baslik}
        </Text>
        {sayfa.ornekMetin ? (
          <Notice>Bu metin örnektir: Donanex bir okul/demo projesi; burası gerçek bir hukuk metni değildir.</Notice>
        ) : null}
        {sayfa.bolumler.map((b, i) => (
          <View key={i} style={{ gap: 6 }}>
            {b.baslik ? <Text style={st.bolum}>{b.baslik}</Text> : null}
            {(b.paragraflar ?? []).map((p, j) => (
              <Text key={j} style={st.paragraf}>
                {p}
              </Text>
            ))}
            {(b.liste ?? []).map((m, k) => (
              <View key={k} style={{ flexDirection: "row", gap: 8 }}>
                <Text style={st.paragraf}>•</Text>
                <Text style={[st.paragraf, { flex: 1 }]}>{m}</Text>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </>
  );
}

const st = StyleSheet.create({
  baslik: { fontSize: 28, fontWeight: "700", letterSpacing: -0.8, color: colors.murekkep900 },
  bolum: { fontSize: 20, fontWeight: "700", letterSpacing: -0.4, color: colors.murekkep900 },
  paragraf: { fontSize: 14, color: colors.murekkep700, lineHeight: 21 }
});
