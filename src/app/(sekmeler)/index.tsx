import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useState } from "react";
import { Animated, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/lib/api";
import { canChangeServer, imageSource } from "@/lib/server";
import { freshProductListRoute } from "@/lib/product-list-route";
import { useSession } from "@/features/auth/session";
import { useToast } from "@/components/toast";
import { HomeSlider, type Banner, type Category } from "@/features/catalog/home-slider";
import { SectionHeader, EmptyState, Button, Loading } from "@/components/ui";
import { ProductCard, type Product } from "@/features/catalog/product-card";
import { ScrollItem, ScrollTitle, useScrollValue } from "@/components/scroll-motion";
import { followScroll } from "@/components/tab-bar-state";
import { PressScale } from "@/components/motion";
import { useTabBarSpace } from "@/components/tab-bar";
import { BrandLogo } from "@/features/catalog/brand-logo";
import { NewYearBanner, NewYearHat, NewYearLights } from "@/features/new-year/decorations";
import { useNewYear } from "@/features/new-year/new-year";
import { spacing, radius, colors } from "@/theme";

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

const FARKLAR: { ikon: keyof typeof Ionicons.glyphMap; baslik: string; ek: string }[] = [
  { ikon: "cart-outline", baslik: "Tek sepet, tek ödeme.", ek: "Farklı mağazalardan birlikte alın." },
  { ikon: "cube-outline", baslik: "Kargo ücretsiz.", ek: "Her mağaza kendi paketini gönderir." },
  { ikon: "person-outline", baslik: "Üye olmadan sipariş.", ek: "Hesap açmanız gerekmez." }
];

export default function AnaSayfa() {
  const router = useRouter();
  const ust = useSafeAreaInsets().top;
  const altBosluk = useTabBarSpace();
  const { kullanici } = useSession();
  const mesaj = useToast();
  const { yenile: yilbasiYenile } = useNewYear();
  const [kategoriler, setKategoriler] = useState<Category[]>([]);
  const [sonGelenler, setSonGelenler] = useState<Product[]>([]);
  const [bannerlar, setBannerlar] = useState<Banner[]>([]);
  const [magazalar, setMagazalar] = useState<Magaza[]>([]);
  const [markalar, setMarkalar] = useState<Marka[]>([]);
  const [okunmamisSayi, setOkunmamis] = useState(0);
  // Çıkış yapınca rozet hemen kaybolsun: sayı oturuma göre türetiliyor.
  const okunmamis = kullanici ? okunmamisSayi : 0;
  const [durum, setDurum] = useState<"yukleniyor" | "hazir" | "hata">("yukleniyor");
  const [hata, setHata] = useState("");
  const [yenileniyor, setYenileniyor] = useState(false);
  // İçerik sabit üst menünün altına girince ince bir ayırıcı çizgi belirir.
  const [kaydi, setKaydi] = useState(false);
  const { deger: kaydirma, onScroll } = useScrollValue(
    "y",
    useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
      setKaydi(e.nativeEvent.contentOffset.y > 4);
      followScroll(e);
    }, [])
  );

  /** Hata metnini döndürür; başarılıysa null. */
  const yukle = useCallback(async (): Promise<string | null> => {
    try {
      const [k, u, m, b, r] = await Promise.all([
        api.get<{ items: Category[] }>("/categories"),
        api.get<{ items: Product[] }>("/products?pageSize=8&sort=newest"),
        api.get<{ items: Magaza[] }>("/storefront/stores"),
        // Banner yüklenemezse ana sayfa bozulmaz: kategori slaytları gösterilir.
        api.get<{ items: Banner[] }>("/banners?alan=home_hero").catch(() => ({ items: [] as Banner[] })),
        api.get<{ items: Marka[] }>("/brands").catch(() => ({ items: [] as Marka[] }))
      ]);
      setKategoriler(k.items ?? []);
      setSonGelenler(u.items ?? []);
      setMagazalar(m.items ?? []);
      setBannerlar(b.items ?? []);
      setMarkalar([...(r.items ?? [])].sort((x, y) => y.productCount - x.productCount));
      setDurum("hazir");
      return null;
    } catch (e) {
      setHata(errorMessage(e));
      // Yenileme başarısız olunca yüklü vitrin ekranda kalır.
      setDurum((d) => (d === "hazir" ? d : "hata"));
      return errorMessage(e);
    }
  }, []);

  useEffect(() => {
    void yukle();
  }, [yukle]);

  const okunmamisOku = useCallback(() => {
    if (!kullanici) return;
    api
      .get<{ unread: number }>("/me/notifications/unread-count")
      .then((r) => setOkunmamis(r.unread ?? 0))
      .catch(() => {});
  }, [kullanici]);

  // Bildirimler okunup dönülünce rozet eski sayıda kalmasın.
  useFocusEffect(okunmamisOku);

  async function yenile() {
    setYenileniyor(true);
    okunmamisOku();
    void yilbasiYenile();
    const sorun = await yukle();
    if (sorun && durum === "hazir") mesaj(sorun, "hata");
    setYenileniyor(false);
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.murekkep50 }}>
      <View style={[st.baslik, { paddingTop: ust + spacing.xs }, kaydi && { borderBottomColor: colors.murekkep200 }]}>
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
            <NewYearHat />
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

      <Pressable style={st.arama} onPress={() => router.navigate(`/urunler?kategori=&ara=${Date.now()}`)} accessibilityRole="search" accessibilityLabel="Ürün, marka veya mağaza ara">
        <Ionicons name="search" size={18} color={colors.murekkep500} />
        <Text style={st.aramaYazi}>Ürün, marka veya mağaza ara</Text>
      </Pressable>
      </View>
      <NewYearLights />

    <Animated.ScrollView
      onScroll={onScroll}
      scrollEventThrottle={16}
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: altBosluk + spacing.l }}
      refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={yenile} tintColor={colors.marka600} />}
    >

      <NewYearBanner />
      {durum === "yukleniyor" ? <Loading yazi="Vitrin hazırlanıyor…" /> : null}
      {durum === "hata" ? (
        <EmptyState ikon="cloud-offline-outline" baslik="Mağazaya ulaşılamadı" aciklama={hata}>
          <Button baslik="Tekrar dene" onPress={() => { setDurum("yukleniyor"); void yukle(); }} />
          {canChangeServer() ? (
            <Button baslik="Sunucu adresini değiştir" tur="hayalet" onPress={() => router.push("/sunucu")} style={{ marginTop: 8 }} />
          ) : null}
        </EmptyState>
      ) : null}

      {durum === "hazir" ? (
        <>
          <ScrollTitle kaydirma={kaydirma}>
          <Text style={st.buyukBaslik} accessibilityRole="header">
            Mağaza.<Text style={{ color: colors.murekkep500 }}> Aradığınız donanım, tek sepette.</Text>
          </Text>
          </ScrollTitle>

          <ScrollItem kaydirma={kaydirma}>
          <FlatList
            horizontal
            data={kategoriler}
            keyExtractor={(k) => k.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: spacing.l, gap: spacing.s }}
            renderItem={({ item }) => (
              <PressScale
                oran={0.94}
                style={st.kategori}
                onPress={() => router.push(freshProductListRoute(`/urunler?kategori=${item.slug}`) as never)}
                accessibilityRole="link"
                accessibilityLabel={`${item.name}, ${item.productCount} ürün`}
              >
                <View style={st.kategoriResim}>
                  {item.imageUrl ? <Image source={imageSource(item.imageUrl)} style={{ flex: 1 }} contentFit="contain" /> : null}
                </View>
                <Text style={st.kategoriAd} numberOfLines={2}>
                  {item.name}
                </Text>
              </PressScale>
            )}
          />
          </ScrollItem>

          <ScrollItem kaydirma={kaydirma} style={st.bolum}>
            <SectionHeader baslik="Öne çıkanlar." ek="Yakından bakın." />
            <HomeSlider kategoriler={kategoriler} bannerlar={bannerlar} />
          </ScrollItem>

          <ScrollItem kaydirma={kaydirma} style={st.bolum}>
            <SectionHeader
              baslik="Son gelenler."
              ek="Rafta yeni."
              sag={
                <Pressable onPress={() => router.push(freshProductListRoute("/urunler?kategori=&siralama=newest") as never)} hitSlop={12} accessibilityRole="link">
                  <Text style={st.tumu}>Tümü</Text>
                </Pressable>
              }
            />
            <FlatList
              horizontal
              data={sonGelenler}
              keyExtractor={(u) => u.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: spacing.l, gap: spacing.m }}
              renderItem={({ item }) => <ProductCard urun={item} genislik={180} />}
            />
          </ScrollItem>

          <ScrollItem kaydirma={kaydirma} style={st.bolum}>
            <SectionHeader baslik="Donanex farkı." ek="Kolay alışveriş." />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.l, gap: spacing.m }}>
              {FARKLAR.map((f) => (
                <View key={f.baslik} style={st.fark}>
                  <Ionicons name={f.ikon} size={32} color={colors.marka600} />
                  <Text style={st.farkYazi}>
                    {f.baslik}
                    <Text style={{ color: colors.murekkep500 }}> {f.ek}</Text>
                  </Text>
                </View>
              ))}
            </ScrollView>
          </ScrollItem>

          {markalar.length ? (
            <ScrollItem kaydirma={kaydirma} style={st.bolum}>
              <SectionHeader baslik="Markalar." ek="Sevdiğiniz isimler." />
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
                    <Text style={st.markaAd} numberOfLines={1}>
                      {item.name}
                    </Text>
                  </Pressable>
                )}
              />
            </ScrollItem>
          ) : null}

          <ScrollItem kaydirma={kaydirma} style={st.bolum}>
              <SectionHeader
                baslik="Mağazalar."
                ek="Satıcıları keşfedin."
                sag={
                  <Pressable onPress={() => router.push("/magazalar")} hitSlop={8} accessibilityRole="link">
                    <Text style={st.tumu}>Tümü</Text>
                  </Pressable>
                }
              />
            <View style={st.magazaListe}>
            {magazalar.map((m, i) => (
              <Pressable
                key={m.id}
                onPress={() => router.push(`/magaza/${m.slug}`)}
                style={({ pressed }) => [st.magaza, i > 0 && st.magazaAyrac, pressed && { backgroundColor: colors.murekkep100 }]}
                accessibilityRole="link"
                accessibilityLabel={`${m.name}, ${m.productCount} ürün`}
              >
                <BrandLogo ad={m.name} logoUrl={m.logoUrl} boyut={48} />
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
          </ScrollItem>
        </>
      ) : null}
    </Animated.ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  baslik: {
    backgroundColor: colors.murekkep50,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "transparent"
  },
  buyukBaslik: { fontSize: 33, lineHeight: 38, fontWeight: "700", letterSpacing: -1.1, color: colors.murekkep900, marginHorizontal: spacing.l, marginTop: spacing.m, marginBottom: spacing.xl },
  bolum: { marginTop: 36 },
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
    marginTop: spacing.xs,
    height: 44,
    borderRadius: radius.m,
    backgroundColor: colors.beyaz,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: spacing.m
  },
  aramaYazi: { color: colors.murekkep500, fontSize: 15 },
  kategori: { width: 92, alignItems: "center", gap: 8 },
  kategoriResim: { width: 92, height: 76, borderRadius: radius.l, backgroundColor: colors.beyaz, padding: 10 },
  kategoriAd: { fontSize: 13, fontWeight: "600", color: colors.murekkep900, textAlign: "center" },
  fark: { width: 236, minHeight: 168, borderRadius: radius.xl, backgroundColor: colors.beyaz, padding: 22, gap: 14 },
  farkYazi: { fontSize: 19, lineHeight: 24, fontWeight: "700", letterSpacing: -0.4, color: colors.murekkep900 },
  marka: { width: 76, alignItems: "center", gap: 6 },
  markaAd: { fontSize: 12, fontWeight: "600", color: colors.murekkep700 },
  tumu: { color: colors.marka700, fontWeight: "600", fontSize: 16 },
  magazaListe: { marginHorizontal: spacing.l, backgroundColor: colors.beyaz, borderRadius: radius.xl, overflow: "hidden" },
  magazaAyrac: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.murekkep200 },
  magaza: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.m,
    padding: spacing.l
  },
  magazaAd: { fontSize: 15, fontWeight: "700", color: colors.murekkep900 },
  magazaAciklama: { fontSize: 12, color: colors.murekkep500, lineHeight: 17 },
  magazaSayi: { fontSize: 12, color: colors.murekkep500 }
});
