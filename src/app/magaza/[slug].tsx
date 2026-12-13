import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { Stack, useLocalSearchParams } from "expo-router";
import { api, isNotFound, queryString } from "@/lib/api";
import { imageSource } from "@/lib/server";
import { EmptyState, Loading, LoadError } from "@/components/ui";
import { ProductCard, type Product } from "@/features/catalog/product-card";
import { ListFooter, usePaginatedList, type Page } from "@/hooks/use-paginated-list";
import { spacing, radius, colors } from "@/theme";

interface Magaza {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  logoUrl?: string | null;
  productCount: number;
}

export default function MagazaSayfasi() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [magaza, setMagaza] = useState<Magaza | null>(null);
  const [durum, setDurum] = useState<"yukleniyor" | "hazir" | "yok" | "hata">("yukleniyor");
  const [hataMetni, setHataMetni] = useState("");

  const getir = useCallback(
    (no: number) => api.get<Page<Product>>(`/products${queryString({ store: slug, page: no, pageSize: 20 })}`),
    [slug]
  );
  const { liste: urunler, hata: urunHatasi, ekYukleniyor, yenile: urunleriYenile, devami, tekrarDene } = usePaginatedList(getir);

  const yukle = useCallback(() => {
    setHataMetni("");
    api
      .get<Magaza>(`/storefront/stores/${slug}`)
      .then((m) => {
        setMagaza(m);
        setDurum("hazir");
        return urunleriYenile();
      })
      .catch((e) => {
        setHataMetni(errorMessage(e));
        setDurum((d) => (d === "hazir" ? d : isNotFound(e) ? "yok" : "hata"));
      });
  }, [slug, urunleriYenile]);

  useEffect(() => yukle(), [yukle]);

  if (durum === "yukleniyor") return <Loading />;
  if (durum === "hata")
    return (
      <LoadError
        baslik="Mağaza yüklenemedi"
        mesaj={hataMetni}
        onTekrar={() => {
          setDurum("yukleniyor");
          yukle();
        }}
      />
    );
  if (durum === "yok" || !magaza) return <EmptyState ikon="storefront-outline" baslik="Mağaza bulunamadı" aciklama="Mağaza kapanmış ya da adres değişmiş olabilir." />;

  return (
    <>
      <Stack.Screen options={{ title: magaza.name }} />
      <FlatList
        data={urunler ?? []}
        keyExtractor={(u) => u.id}
        numColumns={2}
        columnWrapperStyle={{ gap: spacing.m }}
        contentContainerStyle={{ padding: spacing.l, gap: spacing.m }}
        onEndReached={() => void devami()}
        ListFooterComponent={
          <ListFooter
            yukleniyor={ekYukleniyor || (!urunler && !urunHatasi)}
            hata={urunHatasi}
            onTekrar={tekrarDene}
          />
        }
        onEndReachedThreshold={0.5}
        ListHeaderComponent={
          <View style={st.ust}>
            <View style={st.logo}>{magaza.logoUrl ? <Image source={imageSource(magaza.logoUrl)} style={{ flex: 1 }} contentFit="contain" /> : null}</View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={st.ad}>{magaza.name}</Text>
              {magaza.description ? <Text style={st.aciklama}>{magaza.description}</Text> : null}
              <Text style={st.sayi}>{magaza.productCount} ürün</Text>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={{ flex: 1, maxWidth: "50%" }}>
            <ProductCard urun={item} />
          </View>
        )}
        ListEmptyComponent={urunler ? <EmptyState baslik="Bu mağazada henüz ürün yok" /> : undefined}
      />
    </>
  );
}

const st = StyleSheet.create({
  ust: {
    flexDirection: "row",
    gap: spacing.m,
    backgroundColor: colors.beyaz,
    borderRadius: radius.l,
    borderWidth: 1,
    borderColor: colors.murekkep100,
    padding: spacing.l,
    marginBottom: spacing.s
  },
  logo: { width: 64, height: 64, borderRadius: radius.m, backgroundColor: colors.murekkep50, padding: 8 },
  ad: { fontSize: 19, fontWeight: "600", color: colors.murekkep900 },
  aciklama: { fontSize: 13, color: colors.murekkep600, lineHeight: 19 },
  sayi: { fontSize: 12, color: colors.marka600, fontWeight: "700" }
});
