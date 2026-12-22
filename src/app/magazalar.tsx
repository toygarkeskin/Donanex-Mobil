import { errorMessage } from "@/lib/errors";
import { useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api, queryString } from "@/lib/api";
import { EmptyState, Loading, LoadError } from "@/components/ui";
import { BrandLogo } from "@/features/catalog/brand-logo";
import { PressScale } from "@/components/motion";
import { spacing, radius, colors } from "@/theme";

interface Magaza {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  logoUrl?: string | null;
  productCount: number;
}

/** Bütün mağazalar; yazdıkça süzülür (web'deki /magazalar). */
export default function Magazalar() {
  const router = useRouter();
  const [arama, setArama] = useState("");
  const [liste, setListe] = useState<Magaza[] | null>(null);
  const [hata, setHata] = useState("");
  const [deneme, setDeneme] = useState(0);

  useEffect(() => {
    // Önceki aramanın geç gelen yanıtı yenisinin üstüne yazmasın.
    let iptal = false;
    // Her tuşta değil, yazma durunca: kısa bekleme isteği azaltıyor.
    const zaman = setTimeout(() => {
      api
        .get<{ items: Magaza[] }>(`/storefront/stores${queryString({ q: arama.trim() })}`)
        .then((r) => {
          if (iptal) return;
          setListe(r.items);
          setHata("");
        })
        .catch((e) => {
          if (!iptal) setHata(errorMessage(e));
        });
    }, 250);
    return () => {
      iptal = true;
      clearTimeout(zaman);
    };
  }, [arama, deneme]);

  return (
    <FlatList
      data={liste ?? []}
      keyExtractor={(m) => m.id}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: spacing.l, gap: spacing.m }}
      ListHeaderComponent={
        <View style={{ gap: spacing.s }}>
          <View style={st.arama}>
            <Ionicons name="search" size={18} color={colors.murekkep400} />
            <TextInput
              value={arama}
              onChangeText={setArama}
              placeholder="Mağaza ara"
              placeholderTextColor={colors.murekkep400}
              style={st.aramaAlan}
              returnKeyType="search"
              accessibilityLabel="Mağaza ara"
            />
          </View>
          {hata && liste ? <Text style={{ color: colors.kirmizi }}>{hata}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        liste === null ? (
          hata ? (
            <LoadError
              baslik="Mağazalar yüklenemedi"
              mesaj={hata}
              onTekrar={() => {
                setHata("");
                setDeneme((n) => n + 1);
              }}
            />
          ) : (
            <Loading />
          )
        ) : (
          <EmptyState ikon="storefront-outline" baslik={arama ? "Aramanıza uygun mağaza yok" : "Henüz mağaza yok"} />
        )
      }
      renderItem={({ item }) => (
        <PressScale
          onPress={() => router.push(`/magaza/${item.slug}`)}
          style={st.kart}
          accessibilityRole="link"
          accessibilityLabel={`${item.name}, ${item.productCount} ürün`}
        >
          <BrandLogo ad={item.name} logoUrl={item.logoUrl} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={st.ad}>{item.name}</Text>
            {item.description ? (
              <Text style={st.aciklama} numberOfLines={2}>
                {item.description}
              </Text>
            ) : null}
            <Text style={st.sayi}>{item.productCount} ürün</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.murekkep300} />
        </PressScale>
      )}
    />
  );
}

const st = StyleSheet.create({
  arama: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.beyaz,
    borderRadius: radius.m,
    paddingHorizontal: spacing.m
  },
  aramaAlan: { flex: 1, minHeight: 46, fontSize: 16, color: colors.murekkep900 },
  kart: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.m,
    backgroundColor: colors.beyaz,
    borderRadius: radius.xl,
    padding: spacing.l
  },
  ad: { fontSize: 17, fontWeight: "700", letterSpacing: -0.3, color: colors.murekkep900 },
  aciklama: { fontSize: 13, color: colors.murekkep600, lineHeight: 18 },
  sayi: { fontSize: 12, color: colors.marka600, fontWeight: "700" }
});
