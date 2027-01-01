import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { Image } from "expo-image";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { api, isNotFound } from "@/lib/api";
import { formatMoney, formatNumber, type Money } from "@/lib/format";
import { imageSource } from "@/lib/server";
import { useCart } from "@/features/cart/cart";
import { useToast } from "@/components/toast";
import { useFavorites } from "@/features/catalog/favorites";
import { FloatingBar } from "@/components/motion";
import { ScrollItem, ScrollPhoto, ScrollTitle, useScrollValue } from "@/components/scroll-motion";
import { EmptyState, Button, Loading, LoadError, SectionHeader } from "@/components/ui";
import { StarRating } from "@/features/catalog/star-rating";
import { RecommendationStrip } from "@/features/catalog/recommendation-strip";
import { ProductReviews, type ReviewSummary } from "@/features/catalog/product-reviews";
import { ProductQuestions } from "@/features/catalog/product-questions";
import { ProductCard, type Product } from "@/features/catalog/product-card";
import { spacing, radius, colors } from "@/theme";

/** Bu kadar kaydırınca (fotoğraf görülmüş olur) satın alma çubuğu gelir. */
const CUBUK_ESIGI = 140;

interface UrunDetay extends Product {
  description?: string | null;
  galleryUrls?: string[];
  storeDescription?: string | null;
  sku?: string | null;
  price: Money;
  /** Varyantlı üründe seçenek eksenleri, bu ürünün seçenekleri ve satıştaki kardeşler. */
  variantAxes?: string[] | null;
  variantOptions?: Record<string, string> | null;
  variants?:
    | {
        id: string;
        slug: string;
        sku: string;
        options: Record<string, string>;
        stock: number;
        price: Money;
      }[]
    | null;
}

export default function UrunSayfasi() {
  const { magaza, urun: urunSlug } = useLocalSearchParams<{
    magaza: string;
    urun: string;
  }>();
  const router = useRouter();
  const sepet = useCart();
  const mesaj = useToast();
  const favori = useFavorites();
  const alt = useSafeAreaInsets().bottom;
  const galeriEni = useWindowDimensions().width - spacing.l * 2;
  // Ürün adı ekrandan çıkınca sabit üst menüde görünür.
  const [adGizlendi, setAdGizlendi] = useState(false);
  // Kullanıcı ürünü incelemeden satın alma çubuğu çıkmaz.
  const [cubukAcik, setCubukAcik] = useState(false);
  const [gorunenBoy, setGorunenBoy] = useState(0);
  const [icerikBoyu, setIcerikBoyu] = useState(0);
  const { deger: kaydirma, onScroll } = useScrollValue(
    "y",
    useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      setAdGizlendi(y > 90);
      setCubukAcik(y > CUBUK_ESIGI);
    }, [])
  );
  const [urun, setUrun] = useState<UrunDetay | null>(null);
  const [durum, setDurum] = useState<"yukleniyor" | "hazir" | "yok" | "hata">(
    "yukleniyor",
  );
  const [hataMetni, setHataMetni] = useState("");
  const [sira, setSira] = useState(0);
  const [adet, setAdet] = useState(1);
  const [ekleniyor, setEkleniyor] = useState(false);
  const [ozet, setOzet] = useState<ReviewSummary | null>(null);
  const [benzerler, setBenzerler] = useState<Product[]>([]);

  /** Seçenek hızlı değişince önceki ürünün geç gelen yanıtı yok sayılır. */
  const istekNo = useRef(0);

  const yukle = useCallback(() => {
    const no = ++istekNo.current;
    setHataMetni("");
    api
      .get<UrunDetay>(`/products/${encodeURIComponent(magaza)}/${encodeURIComponent(urunSlug)}`)
      .then((u) => {
        if (no !== istekNo.current) return;
        setUrun(u);
        setDurum("hazir");
        return api.get<{ items: Product[] }>(
          `/products?category=${encodeURIComponent(u.categorySlug ?? "")}&pageSize=8`,
        );
      })
      .then(
        (r) =>
          r && no === istekNo.current && setBenzerler((r.items ?? []).filter((b) => b.slug !== urunSlug)),
      )
      .catch((e) => {
        if (no !== istekNo.current) return;
        setHataMetni(errorMessage(e));
        // Ürün geldikten sonra benzer ürünler yüklenemezse sayfa açık kalır.
        setDurum((d) => (d === "hazir" ? d : isNotFound(e) ? "yok" : "hata"));
      });
  }, [magaza, urunSlug]);

  useEffect(() => {
    setDurum("yukleniyor");
    setSira(0);
    setAdet(1);
    setBenzerler([]);
    setOzet(null);
    yukle();
  }, [yukle]);

  const ozetGeldi = useCallback((o: ReviewSummary | null) => setOzet(o), []);

  if (durum === "yukleniyor") return <Loading />;
  if (durum === "hata")
    return (
      <LoadError
        baslik="Ürün yüklenemedi"
        mesaj={hataMetni}
        onTekrar={() => {
          setDurum("yukleniyor");
          yukle();
        }}
      />
    );
  if (durum === "yok" || !urun)
    return (
      <EmptyState
        ikon="help-circle-outline"
        baslik="Ürün bulunamadı"
        aciklama="Ürün kaldırılmış ya da satıcı mağazasını kapatmış olabilir."
      >
        <Button
          baslik="Ürünlere dön"
          onPress={() => router.replace("/urunler")}
        />
      </EmptyState>
    );

  const gorseller = [urun.imageUrl, ...(urun.galleryUrls ?? [])].filter(
    Boolean,
  ) as string[];
  const tukendi = urun.stock <= 0;

  // Varyant seçici: seçim kardeş ürünün sayfasına geçer (her varyant ayrı ürün).
  const eksenler = urun.variantAxes ?? [];
  const varyantlar = urun.variants ?? [];
  const degerler = (eksen: string) =>
    [
      ...new Set(varyantlar.map((v) => v.options?.[eksen]).filter(Boolean)),
    ] as string[];
  const varyantBul = (eksen: string, deger: string) => {
    const secili = { ...(urun.variantOptions ?? {}), [eksen]: deger };
    return (
      varyantlar.find((v) =>
        eksenler.every((e) => v.options?.[e] === secili[e]),
      ) ?? varyantlar.find((v) => v.options?.[eksen] === deger)
    );
  };
  // Aynı ürünün diğer varyantları "benzer" sayılmaz; onlar seçicide.
  const kardesler = new Set(varyantlar.map((v) => v.id));
  const benzerlerTemiz = benzerler.filter((b) => !kardesler.has(b.id));
  const varyantSec = (eksen: string, deger: string) => {
    const v = varyantBul(eksen, deger);
    if (v && v.slug !== urun.slug)
      router.replace(`/urun/${urun.storeSlug}/${v.slug}`);
  };

  async function ekle() {
    if (!urun) return;
    setEkleniyor(true);
    try {
      await sepet.ekle(urun.id, adet);
      mesaj(`${adet} adet sepete eklendi.`, "basari");
    } catch (e) {
      mesaj(errorMessage(e), "hata");
    } finally {
      setEkleniyor(false);
    }
  }

  // Büyük ekranda sayfa kaymıyorsa çubuk baştan görünür; yoksa ürün alınamazdı.
  const kaymaz = gorunenBoy > 0 && icerikBoyu > 0 && icerikBoyu - gorunenBoy <= CUBUK_ESIGI;

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          title: adGizlendi ? urun.name : "",
          headerRight: () => (
            <Pressable
              onPress={() => void favori.degistir(urun.id)}
              style={st.kalp}
              accessibilityRole="button"
              accessibilityLabel={favori.var(urun.id) ? "Favorilerden çıkar" : "Favorilere ekle"}
              accessibilityState={{ selected: favori.var(urun.id) }}
            >
              <Ionicons
                name={favori.var(urun.id) ? "heart" : "heart-outline"}
                size={24}
                color={favori.var(urun.id) ? colors.kirmizi : colors.murekkep800}
              />
            </Pressable>
          ),
        }}
      />
      <Animated.ScrollView
        contentContainerStyle={{ paddingBottom: 110 + alt }}
        onScroll={onScroll}
        onLayout={(e) => setGorunenBoy(e.nativeEvent.layout.height)}
        onContentSizeChange={(_en, boy) => setIcerikBoyu(boy)}
        scrollEventThrottle={16}
      >
        <View style={{ paddingHorizontal: spacing.l, paddingTop: spacing.xs, gap: spacing.s }}>
          <ScrollTitle kaydirma={kaydirma} style={{ gap: spacing.s }}>
          {urun.brandName ? (
            urun.brandSlug ? (
              <Pressable
                onPress={() => router.push(`/marka/${urun.brandSlug}`)}
                hitSlop={8}
                accessibilityRole="link"
                style={{ alignSelf: "flex-start" }}
              >
                <Text style={st.marka}>{urun.brandName} ›</Text>
              </Pressable>
            ) : (
              <Text style={st.marka}>{urun.brandName}</Text>
            )
          ) : null}
          <Text style={st.ad} accessibilityRole="header">
            {urun.name}
          </Text>
          {ozet?.count ? (
            <View style={st.puan}>
              <StarRating puan={ozet.average} />
              <Text style={st.puanYazi}>
                {formatNumber(ozet.average)} · {ozet.count} değerlendirme
              </Text>
            </View>
          ) : null}
          <Text style={st.fiyat}>{formatMoney(urun.price)}</Text>
          </ScrollTitle>
          <ScrollPhoto kaydirma={kaydirma} style={st.galeri}>
          <FlatList
            horizontal
            pagingEnabled
            data={gorseller}
            keyExtractor={(g, i) => `${g}-${i}`}
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) =>
              setSira(Math.round(e.nativeEvent.contentOffset.x / galeriEni))
            }
            renderItem={({ item }) => (
              <View
                style={{
                  width: galeriEni,
                  height: Math.min(galeriEni, 380),
                  padding: spacing.xl,
                }}
              >
                <Image
                  source={imageSource(item)}
                  style={{ flex: 1 }}
                  contentFit="contain"
                  accessibilityLabel={urun.name}
                />
              </View>
            )}
          />
          {gorseller.length > 1 ? (
            <View style={st.noktalar}>
              {gorseller.map((_, i) => (
                <View key={i} style={[st.nokta, i === sira && st.noktaAktif]} />
              ))}
            </View>
          ) : null}
          </ScrollPhoto>
          {eksenler.length && varyantlar.length > 1
            ? eksenler.map((eksen) => (
                <View key={eksen} style={{ gap: 6, marginTop: 4 }}>
                  <Text style={st.eksen}>
                    {eksen}:{" "}
                    <Text style={{ fontWeight: "400" }}>
                      {urun.variantOptions?.[eksen]}
                    </Text>
                  </Text>
                  <View
                    style={st.secenekler}
                    accessibilityRole="radiogroup"
                    accessibilityLabel={eksen}
                  >
                    {degerler(eksen).map((deger) => {
                      const secili = urun.variantOptions?.[eksen] === deger;
                      const yok = !((varyantBul(eksen, deger)?.stock ?? 0) > 0);
                      return (
                        <Pressable
                          key={deger}
                          onPress={() => varyantSec(eksen, deger)}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: secili }}
                          style={[
                            st.secenek,
                            secili && st.secenekSecili,
                            yok && { opacity: 0.5 },
                          ]}
                        >
                          <Text
                            style={[
                              st.secenekYazi,
                              secili && st.secenekYaziSecili,
                              yok && { textDecorationLine: "line-through" },
                            ]}
                          >
                            {deger}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))
            : null}
          <ScrollItem kaydirma={kaydirma} style={st.liste}>
          <View style={st.satir}>
            <Ionicons name="cube-outline" size={22} color={colors.marka600} />
            <View style={{ flex: 1 }}>
              <Text style={st.magazaAd}>Kargo ücretsiz</Text>
              <Text style={st.magazaAciklama}>{urun.storeName} gönderir</Text>
            </View>
          </View>
          <View style={[st.satir, st.ayrac]}>
            <Ionicons
              name={tukendi ? "close-circle-outline" : "checkmark-circle-outline"}
              size={22}
              color={tukendi ? colors.kirmizi : colors.yesil}
            />
            <Text style={[st.magazaAd, tukendi && { color: colors.kirmizi }]}>
              {tukendi ? "Stokta yok" : urun.stock <= 5 ? `Son ${urun.stock} ürün` : "Stokta"}
            </Text>
          </View>
          <Pressable
            style={[st.satir, st.ayrac]}
            onPress={() => router.push(`/magaza/${urun.storeSlug}`)}
            accessibilityRole="link"
          >
            <Ionicons
              name="storefront-outline"
              size={22}
              color={colors.marka600}
            />
            <View style={{ flex: 1 }}>
              <Text style={st.magazaAd}>{urun.storeName}</Text>
              {urun.storeDescription ? (
                <Text style={st.magazaAciklama} numberOfLines={2}>
                  {urun.storeDescription}
                </Text>
              ) : null}
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.murekkep300}
            />
          </Pressable>
          </ScrollItem>

          {urun.description ? (
            <ScrollItem kaydirma={kaydirma} style={{ marginTop: spacing.l, gap: 6 }}>
              <Text style={st.bolum}>Ürün açıklaması</Text>
              <Text style={st.aciklama}>{urun.description}</Text>
            </ScrollItem>
          ) : null}
        </View>

        <ScrollItem kaydirma={kaydirma}>
        <RecommendationStrip
          baslik="Bunları da sepete ekleyebilirsiniz"
          urunIdleri={[urun.id]}
        />
        </ScrollItem>

        <ScrollItem
          kaydirma={kaydirma}
          style={{ padding: spacing.l, gap: spacing.xl, marginTop: spacing.s }}
        >
          <ProductReviews urunId={urun.id} ozetGeldi={ozetGeldi} />
          <ProductQuestions urunId={urun.id} />
        </ScrollItem>

        {benzerlerTemiz.length ? (
          <ScrollItem kaydirma={kaydirma}>
            <SectionHeader baslik="Benzer ürünler." ek="Göz atın." />
            <FlatList
              horizontal
              data={benzerlerTemiz}
              keyExtractor={(b) => b.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: spacing.l,
                gap: spacing.m,
              }}
              renderItem={({ item }) => <ProductCard urun={item} genislik={156} />}
            />
          </ScrollItem>
        ) : null}
      </Animated.ScrollView>

      <FloatingBar gorunur={cubukAcik || kaymaz} alt={Math.max(alt, 14)}>
        {!tukendi ? (
          <View style={st.adet}>
            <Pressable
              onPress={() => setAdet(Math.max(1, adet - 1))}
              style={st.adetDugme}
              accessibilityRole="button"
              accessibilityLabel="Adedi azalt"
              disabled={adet <= 1}
            >
              <Ionicons
                name="remove"
                size={18}
                color={adet <= 1 ? colors.murekkep300 : colors.murekkep800}
              />
            </Pressable>
            <Text style={st.adetYazi}>{adet}</Text>
            <Pressable
              onPress={() => setAdet(Math.min(urun.stock, adet + 1))}
              style={st.adetDugme}
              accessibilityRole="button"
              accessibilityLabel="Adedi artır"
              disabled={adet >= urun.stock}
            >
              <Ionicons
                name="add"
                size={18}
                color={adet >= urun.stock ? colors.murekkep300 : colors.murekkep800}
              />
            </Pressable>
          </View>
        ) : null}
        <Button
          baslik={tukendi ? "Stokta yok" : "Sepete ekle"}
          ikon="cart-outline"
          disabled={tukendi}
          yukleniyor={ekleniyor}
          onPress={ekle}
          style={{ flex: 1 }}
        />
      </FloatingBar>
    </View>
  );
}

const st = StyleSheet.create({
  eksen: { fontSize: 13, fontWeight: "700", color: colors.murekkep700 },
  secenekler: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  secenek: {
    borderWidth: 1,
    borderColor: colors.murekkep200,
    borderRadius: radius.m,
    paddingHorizontal: 12,
    minHeight: 44,
    justifyContent: "center",
  },
  secenekSecili: { borderColor: colors.marka600, backgroundColor: colors.marka50 },
  secenekYazi: { fontSize: 14, color: colors.murekkep800 },
  secenekYaziSecili: { color: colors.marka700, fontWeight: "700" },
  kalp: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  galeri: { backgroundColor: colors.beyaz, borderRadius: radius.xl, overflow: "hidden", marginVertical: spacing.s },
  noktalar: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    paddingBottom: spacing.m,
  },
  nokta: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.murekkep200,
  },
  noktaAktif: { width: 18, backgroundColor: colors.marka600 },
  marka: { fontSize: 15, fontWeight: "600", color: colors.marka700 },
  ad: { fontSize: 32, fontWeight: "700", letterSpacing: -1, color: colors.murekkep900, lineHeight: 36 },
  puan: { flexDirection: "row", alignItems: "center", gap: 6 },
  puanYazi: { fontSize: 13, color: colors.murekkep500 },
  fiyat: { fontSize: 20, fontWeight: "600", letterSpacing: -0.4, color: colors.murekkep900 },
  liste: { backgroundColor: colors.beyaz, borderRadius: radius.xl, overflow: "hidden", marginTop: spacing.m },
  satir: { flexDirection: "row", alignItems: "center", gap: spacing.m, minHeight: 60, paddingHorizontal: spacing.l, paddingVertical: spacing.m },
  ayrac: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.murekkep200 },
  magazaAd: { fontSize: 16, fontWeight: "600", color: colors.murekkep900 },
  magazaAciklama: { fontSize: 13, color: colors.murekkep500 },
  bolum: { fontSize: 20, fontWeight: "700", letterSpacing: -0.4, color: colors.murekkep900 },
  aciklama: { fontSize: 16, color: colors.murekkep700, lineHeight: 24 },
  adet: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.murekkep900 + "0F",
    borderRadius: radius.tam,
    height: 50,
  },
  adetDugme: {
    width: 44,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  adetYazi: {
    minWidth: 24,
    textAlign: "center",
    fontWeight: "600",
    fontSize: 16,
    color: colors.murekkep900,
  },
});
