import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import { Animated, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Tabs, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { api, queryString } from "@/lib/api";
import { readProductListFilters } from "@/lib/product-list-route";
import { EmptyState, Loading, LoadError } from "@/components/ui";
import { SlideUp } from "@/components/motion";
import { ScrollItem, useScrollValue } from "@/components/scroll-motion";
import { useTabBarSpace } from "@/components/tab-bar";
import { followScroll } from "@/components/tab-bar-state";
import { ListFooter, usePaginatedList, type Page } from "@/hooks/use-paginated-list";
import { ProductCard, type Product } from "@/features/catalog/product-card";
import { useGridCellWidth } from "@/hooks/use-grid-cell-width";
import type { Category } from "@/features/catalog/home-slider";
import { spacing, radius, colors } from "@/theme";

const SIRALAR = [
  { deger: "newest", etiket: "En yeni" },
  { deger: "price_asc", etiket: "Fiyat artan" },
  { deger: "price_desc", etiket: "Fiyat azalan" },
  { deger: "name_asc", etiket: "İsme göre" }
] as const;

/** Izgaranın üstündeki "… ürün" satırının yaklaşık boyu. */
const LISTE_BASI = 42;

/** `kaldir`: seçim değil, dokununca kalkan filtre. */
function Cip({ secili, etiket, kaldir, onPress }: { secili?: boolean; etiket: string; kaldir?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[st.cip, secili && st.cipSecili]}
      accessibilityRole="button"
      accessibilityLabel={kaldir ? `${etiket} filtresini kaldır` : undefined}
      accessibilityState={kaldir ? undefined : { selected: !!secili }}
    >
      <Text style={[st.cipYazi, secili && { color: colors.beyaz }]}>{etiket}</Text>
      {kaldir ? <Ionicons name="close" size={16} color={colors.murekkep500} /> : null}
    </Pressable>
  );
}

export default function Urunler() {
  const params = useLocalSearchParams();
  const adres = readProductListFilters(params);
  const [aranan, setAranan] = useState(adres.q);
  const [arama, setArama] = useState(adres.q);
  const [kategori, setKategori] = useState<string | null>(adres.kategori || null);
  const [siralama, setSiralama] = useState(adres.siralama);
  const [ek, setEk] = useState(adres.ek);
  const { magaza, marka, min, max, stokta } = ek;
  const [kategoriler, setKategoriler] = useState<Category[]>([]);
  const [siralamaAcik, setSiralamaAcik] = useState(false);
  const alt = useSafeAreaInsets().bottom;
  const altBosluk = useTabBarSpace();
  const hucreEni = useGridCellWidth();
  const { deger: kaydirma, onScroll } = useScrollValue("y", followScroll);
  // Kartların boyu aynı: ilk kart ölçülür, satırın yeri buradan hesaplanır.
  const [kartBoyu, setKartBoyu] = useState(0);
  const aramaKutusu = useRef<ComponentRef<typeof TextInput>>(null);

  // Sekme açık kalır: yeni bir adresle gelince süzgeçler, web'deki gibi, adresten baştan kurulur.
  const ziyaret = JSON.stringify(params);
  const [islenen, setIslenen] = useState(ziyaret);
  if (ziyaret !== islenen) {
    setIslenen(ziyaret);
    // Parametresiz gelişte (ör. boş sepetten) liste bırakıldığı gibi kalır.
    if (ziyaret !== "{}") {
      setKategori(adres.kategori || null);
      setEk(adres.ek);
      // Arama düğmesi yazılan metni ve sıralamayı korur.
      if (!params.ara) {
        setAranan(adres.q);
        setArama(adres.q);
        setSiralama(adres.siralama);
      }
    }
  }

  useEffect(() => {
    if (!params.ara) return;
    const t = setTimeout(() => aramaKutusu.current?.focus(), 300);
    return () => clearTimeout(t);
  }, [params.ara]);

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
      api.get<Page<Product>>(
        `/products${queryString({
          q: arama,
          category: kategori,
          store: magaza,
          brand: marka,
          minPrice: min,
          maxPrice: max,
          inStock: stokta,
          sort: siralama,
          page: no,
          pageSize: 20
        })}`
      ),
    [arama, kategori, magaza, marka, min, max, stokta, siralama]
  );
  const { liste, toplam, hata, ekYukleniyor, yenile, devami, tekrarDene } = usePaginatedList(getir);

  useEffect(() => {
    void yenile();
  }, [yenile]);

  // Mağaza ve marka adı ürünlerden okunur; yeni liste yüklenirken ad kaybolmasın diye son dolu liste tutulur.
  const [sonListe, setSonListe] = useState(liste);
  if (liste?.length && liste !== sonListe) setSonListe(liste);
  const etiketler: Record<keyof typeof ek, (deger: string) => string> = {
    magaza: (d) => sonListe?.find((u) => u.storeSlug === d)?.storeName ?? d,
    marka: (d) => sonListe?.find((u) => u.brandSlug === d)?.brandName ?? d,
    min: (d) => `En az ${d} ₺`,
    max: (d) => `En çok ${d} ₺`,
    stokta: () => "Stokta olanlar"
  };
  const ekFiltreler = (Object.keys(ek) as (keyof typeof ek)[]).flatMap((tur) =>
    ek[tur].split(",").filter(Boolean).map((deger) => ({ tur, deger }))
  );
  const filtreyiKaldir = (tur: keyof typeof ek, deger: string) =>
    setEk((e) => ({ ...e, [tur]: e[tur].split(",").filter((d) => d !== deger).join(",") }));

  return (
    <View style={{ flex: 1 }}>
      <Tabs.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={() => setSiralamaAcik(true)} style={st.sirala} accessibilityRole="button" accessibilityLabel="Sırala" hitSlop={4}>
              <Ionicons name="swap-vertical" size={20} color={colors.murekkep900} />
            </Pressable>
          )
        }}
      />
      <Modal visible={siralamaAcik} transparent animationType="fade" onRequestClose={() => setSiralamaAcik(false)}>
        <Pressable style={st.perde} onPress={() => setSiralamaAcik(false)} accessibilityRole="button" accessibilityLabel="Kapat" />
        <SlideUp style={[st.sayfaAlt, { paddingBottom: alt + spacing.l }]}>
          <Text style={st.sayfaBaslik} accessibilityRole="header">
            Sırala
          </Text>
          {SIRALAR.map((s) => (
            <Pressable
              key={s.deger}
              style={st.secenek}
              accessibilityRole="radio"
              accessibilityState={{ checked: siralama === s.deger }}
              onPress={() => {
                setSiralama(s.deger);
                setSiralamaAcik(false);
              }}
            >
              <Text style={st.secenekYazi}>{s.etiket}</Text>
              {siralama === s.deger ? <Ionicons name="checkmark" size={22} color={colors.marka600} /> : null}
            </Pressable>
          ))}
        </SlideUp>
      </Modal>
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
            <Cip key={k.id} secili={!!kategori?.split(",").includes(k.slug)} etiket={k.name} onPress={() => setKategori(k.slug)} />
          ))}
        </ScrollView>
        {ekFiltreler.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.cipler}>
            {ekFiltreler.map(({ tur, deger }) => (
              <Cip key={`${tur}:${deger}`} kaldir etiket={etiketler[tur](deger)} onPress={() => filtreyiKaldir(tur, deger)} />
            ))}
          </ScrollView>
        ) : null}
      </View>

      {!liste && !hata ? <Loading /> : null}
      {hata && !liste ? <LoadError baslik="Ürünler yüklenemedi" mesaj={hata} onTekrar={() => void yenile()} /> : null}

      {liste ? (
        <Animated.FlatList
          onScroll={onScroll}
          scrollEventThrottle={16}
          data={liste}
          keyExtractor={(u) => u.id}
          numColumns={2}
          columnWrapperStyle={{ gap: spacing.m }}
          ListHeaderComponent={
            <Text style={st.sayi}>
              {toplam} ürün · {SIRALAR.find((s) => s.deger === siralama)?.etiket ?? "En yeni"}
            </Text>
          }
          contentContainerStyle={{ paddingHorizontal: spacing.l, paddingBottom: altBosluk + spacing.s, gap: spacing.m }}
          renderItem={({ item, index }) => (
            <View style={{ width: hucreEni }} onLayout={index === 0 ? (e) => setKartBoyu(e.nativeEvent.layout.height) : undefined}>
              <ScrollItem
                kaydirma={kaydirma}
                konum={{ y: LISTE_BASI + Math.floor(index / 2) * (kartBoyu + spacing.m), boy: kartBoyu }}
                style={{ flex: 1 }}
              >
                <ProductCard urun={item} />
              </ScrollItem>
            </View>
          )}
          onEndReached={devami}
          onEndReachedThreshold={0.5}
          refreshControl={<RefreshControl refreshing={false} onRefresh={() => void yenile()} tintColor={colors.marka600} />}
          ListEmptyComponent={
            <EmptyState
              ikon="search-outline"
              baslik="Sonuç bulunamadı"
              aciklama={
                ekFiltreler.length
                  ? "Filtreleri kaldırmayı ya da farklı bir arama yapmayı deneyin."
                  : arama
                    ? `"${arama}" için ürün yok. Başka bir kelime deneyin.`
                    : "Bu kategoride henüz ürün yok."
              }
            />
          }
          ListFooterComponent={<ListFooter yukleniyor={ekYukleniyor} hata={hata} onTekrar={tekrarDene} />}
        />
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  filtre: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.murekkep200, gap: 10, paddingBottom: 10 },
  sirala: { width: 40, height: 40, borderRadius: 20, marginRight: spacing.l, backgroundColor: colors.beyaz, alignItems: "center", justifyContent: "center" },
  perde: { ...StyleSheet.absoluteFill, backgroundColor: "#00000066" },
  sayfaAlt: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: colors.beyaz, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.xl },
  sayfaBaslik: { fontSize: 22, fontWeight: "700", letterSpacing: -0.5, color: colors.murekkep900, marginBottom: spacing.s },
  secenek: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  secenekYazi: { fontSize: 17, color: colors.murekkep900 },
  arama: {
    marginHorizontal: spacing.l,
    height: 44,
    borderRadius: radius.m,
    backgroundColor: colors.beyaz,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: spacing.m
  },
  aramaAlan: { flex: 1, fontSize: 15, color: colors.murekkep900, height: 44 },
  cipler: { paddingHorizontal: spacing.l, gap: spacing.s, alignItems: "center" },
  cip: {
    paddingHorizontal: spacing.l,
    height: 38,
    borderRadius: radius.tam,
    backgroundColor: colors.beyaz,
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  cipSecili: { backgroundColor: colors.murekkep900 },
  cipYazi: { fontSize: 14, fontWeight: "600", color: colors.murekkep700 },
  sayi: { fontSize: 13, color: colors.murekkep500, marginTop: spacing.m }
});
