import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api, queryString } from "@/lib/api";
import { EmptyState, Loading, LoadError } from "@/components/ui";
import { ListFooter, usePaginatedList, type Page } from "@/hooks/use-paginated-list";
import { ProductCard, type Product } from "@/features/catalog/product-card";
import type { Category } from "@/features/catalog/home-slider";
import { spacing, radius, colors } from "@/theme";

const SIRALAR = [
  { deger: "newest", etiket: "En yeni" },
  { deger: "price_asc", etiket: "Fiyat artan" },
  { deger: "price_desc", etiket: "Fiyat azalan" }
] as const;

function Cip({ secili, etiket, onPress }: { secili: boolean; etiket: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[st.cip, secili && st.cipSecili]}
      accessibilityRole="button"
      accessibilityState={{ selected: secili }}
    >
      <Text style={[st.cipYazi, secili && { color: colors.beyaz }]}>{etiket}</Text>
    </Pressable>
  );
}

export default function Urunler() {
  const params = useLocalSearchParams<{ kategori?: string; siralama?: string; ara?: string; q?: string }>();
  const [aranan, setAranan] = useState(params.q ?? "");
  const [arama, setArama] = useState(params.q ?? "");
  const [kategori, setKategori] = useState<string | null>(params.kategori ?? null);
  const [siralama, setSiralama] = useState<string>(params.siralama ?? "newest");
  const [kategoriler, setKategoriler] = useState<Category[]>([]);
  const aramaKutusu = useRef<ComponentRef<typeof TextInput>>(null);

  // Ana sayfadan gelen kategori / sıralama / arama isteği.
  useEffect(() => {
    if (params.kategori !== undefined) setKategori(params.kategori || null);
    if (params.siralama) setSiralama(params.siralama);
    if (params.ara) setTimeout(() => aramaKutusu.current?.focus(), 300);
  }, [params.kategori, params.siralama, params.ara]);

  useEffect(() => {
    api.get<{ items: Category[] }>("/categories").then((r) => setKategoriler(r.items ?? [])).catch(() => {});
  }, []);

  // Yazarken her harfte istek atılmasın: 350 ms bekleniyor.
  useEffect(() => {
    const t = setTimeout(() => setArama(aranan.trim()), 350);
    return () => clearTimeout(t);
  }, [aranan]);

  const getir = useCallback(
    (no: number) =>
      api.get<Page<Product>>(`/products${queryString({ q: arama || null, category: kategori, sort: siralama, page: no, pageSize: 20 })}`),
    [arama, kategori, siralama]
  );
  const { liste, toplam, hata, ekYukleniyor, yenile, devami, tekrarDene } = usePaginatedList(getir);

  useEffect(() => {
    void yenile();
  }, [yenile]);

  return (
    <View style={{ flex: 1 }}>
      <View style={st.filtre}>
        <View style={st.arama}>
          <Ionicons name="search" size={18} color={colors.murekkep400} />
          <TextInput
            ref={aramaKutusu}
            value={aranan}
            onChangeText={setAranan}
            placeholder="Ürün, marka veya mağaza ara"
            placeholderTextColor={colors.murekkep400}
            style={st.aramaAlan}
            returnKeyType="search"
            accessibilityLabel="Ürün ara"
            autoCorrect={false}
          />
          {aranan ? (
            <Pressable onPress={() => setAranan("")} accessibilityLabel="Aramayı temizle" hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.murekkep400} />
            </Pressable>
          ) : null}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.cipler}>
          <Cip secili={!kategori} etiket="Tümü" onPress={() => setKategori(null)} />
          {kategoriler.map((k) => (
            <Cip key={k.id} secili={kategori === k.slug} etiket={k.name} onPress={() => setKategori(k.slug)} />
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.cipler}>
          {SIRALAR.map((s) => (
            <Cip key={s.deger} secili={siralama === s.deger} etiket={s.etiket} onPress={() => setSiralama(s.deger)} />
          ))}
          {liste ? <Text style={st.sayi}>{toplam} ürün</Text> : null}
        </ScrollView>
      </View>

      {!liste && !hata ? <Loading /> : null}
      {hata && !liste ? <LoadError baslik="Ürünler yüklenemedi" mesaj={hata} onTekrar={() => void yenile()} /> : null}

      {liste ? (
        <FlatList
          data={liste}
          keyExtractor={(u) => u.id}
          numColumns={2}
          columnWrapperStyle={{ gap: spacing.m }}
          contentContainerStyle={{ padding: spacing.l, gap: spacing.m }}
          renderItem={({ item }) => (
            <View style={{ flex: 1, maxWidth: "50%" }}>
              <ProductCard urun={item} />
            </View>
          )}
          onEndReached={devami}
          onEndReachedThreshold={0.5}
          refreshControl={<RefreshControl refreshing={false} onRefresh={() => void yenile()} tintColor={colors.marka600} />}
          ListEmptyComponent={
            <EmptyState
              ikon="search-outline"
              baslik="Sonuç bulunamadı"
              aciklama={arama ? `"${arama}" için ürün yok. Başka bir kelime deneyin.` : "Bu kategoride henüz ürün yok."}
            />
          }
          ListFooterComponent={<ListFooter yukleniyor={ekYukleniyor} hata={hata} onTekrar={tekrarDene} />}
        />
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  filtre: { backgroundColor: colors.beyaz, borderBottomWidth: 1, borderBottomColor: colors.murekkep100, paddingTop: spacing.m, gap: spacing.s, paddingBottom: spacing.s },
  arama: {
    marginHorizontal: spacing.l,
    height: 44,
    borderRadius: radius.tam,
    backgroundColor: colors.murekkep100,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: spacing.m
  },
  aramaAlan: { flex: 1, fontSize: 15, color: colors.murekkep900, height: 44 },
  cipler: { paddingHorizontal: spacing.l, gap: spacing.s, alignItems: "center" },
  cip: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: radius.tam,
    borderWidth: 1,
    borderColor: colors.murekkep200,
    backgroundColor: colors.beyaz,
    justifyContent: "center"
  },
  cipSecili: { backgroundColor: colors.marka600, borderColor: colors.marka600 },
  cipYazi: { fontSize: 13, fontWeight: "600", color: colors.murekkep700 },
  sayi: { fontSize: 12, color: colors.murekkep500, marginLeft: 4 }
});
