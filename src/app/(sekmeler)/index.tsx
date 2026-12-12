import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/lib/api";
import { imageSource } from "@/lib/server";
import { useSession } from "@/features/auth/session";
import { HomeSlider, type Banner, type Category } from "@/features/catalog/home-slider";
import { SectionHeader, EmptyState, Button, Loading } from "@/components/ui";
import { ProductCard, type Product } from "@/features/catalog/product-card";
import { Reveal, ScrollRevealProvider, useScrollReveal } from "@/components/reveal";
import { BrandLogo } from "@/features/catalog/brand-logo";
import { spacing, shadow, radius, colors } from "@/theme";

interface Magaza {
  id: string;
  slug: string;
  name: string;
  description?: string;
  logoUrl?: string | null;
  productCount: number;
}

interface Marka {
  id: string;
  slug: string;
  name: string;
  logoUrl?: string | null;
  productCount: number;
}

export default function AnaSayfa() {
  const router = useRouter();
  const ust = useSafeAreaInsets().top;
  // "Son gelenler" iki sütun; geniş ekranda (tablet) 720 piksellik sütuna sığar.
  const kartGenisligi = (Math.min(useWindowDimensions().width, 720) - spacing.l * 2 - spacing.m) / 2;
  const { kullanici } = useSession();
  const { durum: kaydirma, onScroll } = useScrollReveal();
  const [kategoriler, setKategoriler] = useState<Category[]>([]);
  const [sonGelenler, setSonGelenler] = useState<Product[]>([]);
  const [bannerlar, setBannerlar] = useState<Banner[]>([]);
  const [urunSayisi, setUrunSayisi] = useState(0);
  const [magazalar, setMagazalar] = useState<Magaza[]>([]);
  const [markalar, setMarkalar] = useState<Marka[]>([]);
  const [okunmamisSayi, setOkunmamis] = useState(0);
  // Çıkış yapınca rozet hemen kaybolsun: sayı oturuma göre türetiliyor.
  const okunmamis = kullanici ? okunmamisSayi : 0;
  const [durum, setDurum] = useState<"yukleniyor" | "hazir" | "hata">("yukleniyor");
  const [hata, setHata] = useState("");
  const [yenileniyor, setYenileniyor] = useState(false);

  const yukle = useCallback(async () => {
    try {
      const [k, u, m, b, r] = await Promise.all([
        api.get<{ items: Category[] }>("/categories"),
        api.get<{ items: Product[]; total: number }>("/products?pageSize=8&sort=newest"),
        api.get<{ items: Magaza[] }>("/storefront/stores"),
        // Banner yüklenemezse ana sayfa bozulmaz: kategori slaytları gösterilir.
        api.get<{ items: Banner[] }>("/banners?alan=home_hero").catch(() => ({ items: [] as Banner[] })),
        api.get<{ items: Marka[] }>("/brands").catch(() => ({ items: [] as Marka[] }))
      ]);
      setKategoriler(k.items ?? []);
      setSonGelenler(u.items ?? []);
      setUrunSayisi(u.total ?? 0);
      setMagazalar(m.items ?? []);
      setBannerlar(b.items ?? []);
      setMarkalar([...(r.items ?? [])].sort((x, y) => y.productCount - x.productCount));
      setDurum("hazir");
    } catch (e) {
      setHata(errorMessage(e));
      setDurum("hata");
    }
  }, []);

  useEffect(() => {
    void yukle();
  }, [yukle]);

  useEffect(() => {
    if (!kullanici) return;
    api
      .get<{ unread: number }>("/me/notifications/unread-count")
      .then((r) => setOkunmamis(r.unread ?? 0))
      .catch(() => {});
  }, [kullanici, durum]);

  async function yenile() {
    setYenileniyor(true);
    await yukle();
    setYenileniyor(false);
  }

  return (
    <ScrollRevealProvider value={kaydirma}>
    <ScrollView
      onScroll={onScroll}
      scrollEventThrottle={32}
      style={{ flex: 1, backgroundColor: colors.murekkep50 }}
      contentContainerStyle={{ paddingBottom: spacing.xxl }}
      refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={yenile} tintColor={colors.marka600} />}
    >
      <View style={[st.baslik, { paddingTop: ust + spacing.s }]}>
      <View style={st.ustBar}>
        <View style={st.logo}>
          <View style={st.logoCip}>
            {[7, 14, 21].map((x) => (
              <View key={`u${x}`} style={[st.pinDik, { left: x, top: 0 }]} />
            ))}
            {[7, 14, 21].map((x) => (
              <View key={`a${x}`} style={[st.pinDik, { left: x, bottom: 0 }]} />
            ))}
            {[7, 14, 21].map((y) => (
              <View key={`s${y}`} style={[st.pinYatay, { top: y, left: 0 }]} />
            ))}
            {[7, 14, 21].map((y) => (
              <View key={`g${y}`} style={[st.pinYatay, { top: y, right: 0 }]} />
            ))}
            <View style={st.logoKutu}>
              <Text style={st.logoHarf}>D</Text>
            </View>
          </View>
          <Text style={st.logoYazi}>Donanex</Text>
        </View>
        <Pressable
          onPress={() => router.push(kullanici ? "/bildirimler" : "/giris")}
          style={st.zil}
          accessibilityRole="button"
          accessibilityLabel={okunmamis ? `Bildirimler, ${okunmamis} okunmamış` : "Bildirimler"}
          hitSlop={8}
        >
          <Ionicons name="notifications-outline" size={22} color={colors.murekkep800} />
          {okunmamis ? (
            <View style={st.zilRozet}>
              <Text style={st.zilRozetYazi}>{okunmamis > 9 ? "9+" : okunmamis}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <Pressable style={st.arama} onPress={() => router.push("/urunler?ara=1")} accessibilityRole="search" accessibilityLabel="Ürün, marka veya mağaza ara">
        <Ionicons name="search" size={18} color={colors.marka600} />
        <Text style={st.aramaYazi}>Ürün, marka veya mağaza ara</Text>
      </Pressable>
      </View>

      {durum === "yukleniyor" ? <Loading yazi="Vitrin hazırlanıyor…" /> : null}
      {durum === "hata" ? (
        <EmptyState ikon="cloud-offline-outline" baslik="Mağazaya ulaşılamadı" aciklama={hata}>
          <Button baslik="Tekrar dene" onPress={() => { setDurum("yukleniyor"); void yukle(); }} />
          <Button baslik="Sunucu adresini değiştir" tur="hayalet" onPress={() => router.push("/sunucu")} style={{ marginTop: 8 }} />
        </EmptyState>
      ) : null}

      {durum === "hazir" ? (
        <>
          <HomeSlider kategoriler={kategoriler} urunSayisi={urunSayisi} magazaSayisi={magazalar.length} bannerlar={bannerlar} />

          <Reveal style={{ marginTop: spacing.xl }}>
            <SectionHeader baslik="Kategorilere göz at" />
            <View style={st.izgara}>
              {kategoriler.map((k, i) => (
                <Reveal key={k.id} sira={i % 6}>
                  <Pressable
                    style={({ pressed }) => [st.kategoriKart, { width: kartGenisligi }, pressed && { transform: [{ scale: 0.98 }] }]}
                    onPress={() => router.push(`/urunler?kategori=${k.slug}`)}
                    accessibilityRole="link"
                    accessibilityLabel={`${k.name}, ${k.productCount} ürün`}
                  >
                    <View style={st.kategoriResim}>
                      {k.imageUrl ? <Image source={imageSource(k.imageUrl)} style={{ flex: 1 }} contentFit="contain" /> : null}
                    </View>
                    <Text style={st.kategoriBaslik} numberOfLines={1}>
                      {k.name}
                    </Text>
                    <Text style={st.kategoriSayi}>{k.productCount} ürün</Text>
                  </Pressable>
                </Reveal>
              ))}
            </View>
          </Reveal>

          <View style={{ marginTop: spacing.xl }}>
            <SectionHeader
              baslik="Son gelenler"
              sag={
                <Pressable onPress={() => router.push("/urunler?siralama=newest")} hitSlop={8} accessibilityRole="link">
                  <Text style={st.tumu}>Tümü</Text>
                </Pressable>
              }
            />
            <View style={st.izgara}>
              {sonGelenler.map((u, i) => (
                <Reveal key={u.id} sira={i % 6}>
                  <ProductCard urun={u} genislik={kartGenisligi} />
                </Reveal>
              ))}
            </View>
          </View>

          {markalar.length ? (
            <View style={{ marginTop: spacing.xl }}>
              <SectionHeader baslik="Markalar" />
              <FlatList
                horizontal
                data={markalar}
                keyExtractor={(x) => x.id}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: spacing.l, gap: spacing.m }}
                renderItem={({ item }) => (
                  <Pressable
                    style={st.marka}
                    onPress={() => router.push(`/marka/${item.slug}`)}
                    accessibilityRole="link"
                    accessibilityLabel={`${item.name}, ${item.productCount} ürün`}
                  >
                    <BrandLogo ad={item.name} logoUrl={item.logoUrl} boyut={68} />
                    <Text style={st.kategoriAd} numberOfLines={1}>
                      {item.name}
                    </Text>
                  </Pressable>
                )}
              />
            </View>
          ) : null}

          <View style={{ marginTop: spacing.xl, paddingHorizontal: spacing.l, gap: spacing.m }}>
            <View style={{ marginHorizontal: -spacing.l }}>
              <SectionHeader
                baslik="Mağazalar"
                sag={
                  <Pressable onPress={() => router.push("/magazalar")} hitSlop={8} accessibilityRole="link">
                    <Text style={st.tumu}>Tümü</Text>
                  </Pressable>
                }
              />
            </View>
            {magazalar.map((m) => (
              <Pressable
                key={m.id}
                onPress={() => router.push(`/magaza/${m.slug}`)}
                style={({ pressed }) => [st.magaza, pressed && { transform: [{ scale: 0.98 }] }]}
                accessibilityRole="link"
                accessibilityLabel={`${m.name}, ${m.productCount} ürün`}
              >
                <View style={st.magazaLogo}>
                  {m.logoUrl ? <Image source={imageSource(m.logoUrl)} style={{ flex: 1 }} contentFit="contain" /> : null}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={st.magazaAd}>{m.name}</Text>
                  {m.description ? (
                    <Text style={st.magazaAciklama} numberOfLines={2}>
                      {m.description}
                    </Text>
                  ) : null}
                  <Text style={st.magazaSayi}>{m.productCount} ürün</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.murekkep300} />
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </ScrollView>
    </ScrollRevealProvider>
  );
}

const st = StyleSheet.create({
  baslik: {
    backgroundColor: colors.beyaz,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    marginBottom: spacing.l,
    paddingBottom: spacing.l,
    ...shadow
  },
  izgara: { flexDirection: "row", flexWrap: "wrap", gap: spacing.m, paddingHorizontal: spacing.l },
  logoCip: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  pinDik: { position: "absolute", width: 2.5, height: 5, borderRadius: 1, backgroundColor: colors.marka600 },
  pinYatay: { position: "absolute", width: 5, height: 2.5, borderRadius: 1, backgroundColor: colors.marka600 },
  ustBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.l },
  logo: { flexDirection: "row", alignItems: "center", gap: 8 },
  logoKutu: { width: 24, height: 24, borderRadius: 6, backgroundColor: colors.marka600, alignItems: "center", justifyContent: "center" },
  logoHarf: { color: colors.beyaz, fontWeight: "700", fontSize: 14 },
  logoYazi: { fontSize: 20, fontWeight: "600", color: colors.murekkep900 },
  zil: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  zilRozet: {
    position: "absolute",
    top: 6,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.kirmizi,
    alignItems: "center",
    justifyContent: "center"
  },
  zilRozetYazi: { color: colors.beyaz, fontSize: 10, fontWeight: "600" },
  arama: {
    marginHorizontal: spacing.l,
    marginTop: spacing.s,
    height: 48,
    borderRadius: radius.l,
    backgroundColor: colors.murekkep100,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: spacing.m
  },
  aramaYazi: { color: colors.murekkep500, fontSize: 15 },
  kategoriKart: {
    backgroundColor: colors.urun,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.murekkep100,
    padding: spacing.m
  },
  kategoriResim: { height: 110, padding: spacing.s },
  kategoriBaslik: { fontSize: 16, fontWeight: "600", letterSpacing: -0.2, color: colors.murekkep900, marginTop: spacing.s },
  kategoriSayi: { fontSize: 12, color: colors.murekkep500, marginTop: 2 },
  marka: { width: 76, alignItems: "center", gap: 6 },
  kategoriAd: { fontSize: 12, fontWeight: "600", color: colors.murekkep700 },
  tumu: { color: colors.marka600, fontWeight: "700", fontSize: 14 },
  magaza: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.m,
    backgroundColor: colors.beyaz,
    borderRadius: radius.l,
    borderWidth: 1,
    borderColor: colors.murekkep100,
    padding: spacing.m
  },
  magazaLogo: { width: 52, height: 52, borderRadius: radius.m, backgroundColor: colors.murekkep50, padding: 8 },
  magazaAd: { fontSize: 15, fontWeight: "700", color: colors.murekkep900 },
  magazaAciklama: { fontSize: 12, color: colors.murekkep500, lineHeight: 17 },
  magazaSayi: { fontSize: 12, color: colors.marka600, fontWeight: "600" }
});
