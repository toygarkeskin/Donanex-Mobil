import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { Stack, useLocalSearchParams } from "expo-router";
import { api, bulunamadi, sorgu } from "@/lib/api";
import { resim } from "@/lib/sunucu";
import { Bos, Yukleniyor, YuklemeHatasi } from "@/components/Ui";
import { UrunKart, type Urun } from "@/components/UrunKart";
import { ListeSonu, useSayfaliListe, type SayfaYaniti } from "@/components/useSayfaliListe";
import { bosluk, kose, renk } from "@/tema";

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
    (no: number) => api.get<SayfaYaniti<Urun>>(`/products${sorgu({ store: slug, page: no, pageSize: 20 })}`),
    [slug]
  );
  const { liste: urunler, hata: urunHatasi, ekYukleniyor, yenile: urunleriYenile, devami, tekrarDene } = useSayfaliListe(getir);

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
        setDurum((d) => (d === "hazir" ? d : bulunamadi(e) ? "yok" : "hata"));
      });
  }, [slug, urunleriYenile]);

  useEffect(() => yukle(), [yukle]);

  if (durum === "yukleniyor") return <Yukleniyor />;
  if (durum === "hata")
    return (
      <YuklemeHatasi
        baslik="Mağaza yüklenemedi"
        mesaj={hataMetni}
        onTekrar={() => {
          setDurum("yukleniyor");
          yukle();
        }}
      />
    );
  if (durum === "yok" || !magaza) return <Bos ikon="storefront-outline" baslik="Mağaza bulunamadı" aciklama="Mağaza kapanmış ya da adres değişmiş olabilir." />;

  return (
    <>
      <Stack.Screen options={{ title: magaza.name }} />
      <FlatList
        data={urunler ?? []}
        keyExtractor={(u) => u.id}
        numColumns={2}
        columnWrapperStyle={{ gap: bosluk.m }}
        contentContainerStyle={{ padding: bosluk.l, gap: bosluk.m }}
        onEndReached={() => void devami()}
        ListFooterComponent={
          <ListeSonu
            yukleniyor={ekYukleniyor || (!urunler && !urunHatasi)}
            hata={urunHatasi}
            onTekrar={tekrarDene}
          />
        }
        onEndReachedThreshold={0.5}
        ListHeaderComponent={
          <View style={st.ust}>
            <View style={st.logo}>{magaza.logoUrl ? <Image source={resim(magaza.logoUrl)} style={{ flex: 1 }} contentFit="contain" /> : null}</View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={st.ad}>{magaza.name}</Text>
              {magaza.description ? <Text style={st.aciklama}>{magaza.description}</Text> : null}
              <Text style={st.sayi}>{magaza.productCount} ürün</Text>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={{ flex: 1, maxWidth: "50%" }}>
            <UrunKart urun={item} />
          </View>
        )}
        ListEmptyComponent={urunler ? <Bos baslik="Bu mağazada henüz ürün yok" /> : undefined}
      />
    </>
  );
}

const st = StyleSheet.create({
  ust: {
    flexDirection: "row",
    gap: bosluk.m,
    backgroundColor: renk.beyaz,
    borderRadius: kose.l,
    borderWidth: 1,
    borderColor: renk.murekkep100,
    padding: bosluk.l,
    marginBottom: bosluk.s
  },
  logo: { width: 64, height: 64, borderRadius: kose.m, backgroundColor: renk.murekkep50, padding: 8 },
  ad: { fontSize: 19, fontWeight: "600", color: renk.murekkep900 },
  aciklama: { fontSize: 13, color: renk.murekkep600, lineHeight: 19 },
  sayi: { fontSize: 12, color: renk.marka600, fontWeight: "700" }
});
