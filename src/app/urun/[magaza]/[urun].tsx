import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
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
import { EmptyState, Button, Card, Loading, LoadError } from "@/components/ui";
import { StarRating } from "@/features/catalog/star-rating";
import { RecommendationStrip } from "@/features/catalog/recommendation-strip";
import { ProductReviews, type ReviewSummary } from "@/features/catalog/product-reviews";
import { ProductQuestions } from "@/features/catalog/product-questions";
import { ProductCard, type Product } from "@/features/catalog/product-card";
import { spacing, radius, colors } from "@/theme";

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
  const { width } = useWindowDimensions();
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

  const yukle = useCallback(() => {
    setHataMetni("");
    api
      .get<UrunDetay>(`/products/${magaza}/${urunSlug}`)
      .then((u) => {
        setUrun(u);
        setDurum("hazir");
        return api.get<{ items: Product[] }>(
          `/products?category=${encodeURIComponent(u.categorySlug ?? "")}&pageSize=8`,
        );
      })
      .then(
        (r) =>
          r && setBenzerler((r.items ?? []).filter((b) => b.slug !== urunSlug)),
      )
      .catch((e) => {
        setHataMetni(errorMessage(e));
        // Ürün geldikten sonra benzer ürünler yüklenemezse sayfa açık kalır.
        setDurum((d) => (d === "hazir" ? d : isNotFound(e) ? "yok" : "hata"));
      });
  }, [magaza, urunSlug]);

  useEffect(() => {
    setDurum("yukleniyor");
    setSira(0);
    setAdet(1);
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

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen
        options={{ title: urun.brandName ?? urun.categoryName ?? "Ürün" }}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 110 + alt }}>
        <View style={{ backgroundColor: colors.beyaz }}>
          <Pressable
            onPress={() => void favori.degistir(urun.id)}
            style={st.kalp}
            accessibilityRole="button"
            accessibilityLabel={favori.var(urun.id) ? "Favorilerden çıkar" : "Favorilere ekle"}
            accessibilityState={{ selected: favori.var(urun.id) }}
            hitSlop={8}
          >
            <Ionicons
              name={favori.var(urun.id) ? "heart" : "heart-outline"}
              size={22}
              color={favori.var(urun.id) ? colors.kirmizi : colors.murekkep600}
            />
          </Pressable>
          <FlatList
            horizontal
            pagingEnabled
            data={gorseller}
            keyExtractor={(g, i) => `${g}-${i}`}
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) =>
              setSira(Math.round(e.nativeEvent.contentOffset.x / width))
            }
            renderItem={({ item }) => (
              <View
                style={{
                  width,
                  height: Math.min(width, 420),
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
        </View>

        <View style={{ padding: spacing.l, gap: spacing.s }}>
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
          <Text style={st.fiyat}>{formatMoney(urun.price)}</Text>
          <Text style={[st.stok, tukendi && { color: colors.kirmizi }]}>
            {tukendi
              ? "Stokta yok"
              : urun.stock <= 5
                ? `Son ${urun.stock} ürün`
                : "Stokta"}{" "}
            · Ücretsiz kargo
          </Text>

          <Pressable
            style={st.magaza}
            onPress={() => router.push(`/magaza/${urun.storeSlug}`)}
            accessibilityRole="link"
          >
            <Ionicons
              name="storefront-outline"
              size={20}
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

          {urun.description ? (
            <Card style={{ marginTop: spacing.s, gap: 6 }}>
              <Text style={st.bolum}>Ürün açıklaması</Text>
              <Text style={st.aciklama}>{urun.description}</Text>
            </Card>
          ) : null}
        </View>

        <RecommendationStrip
          baslik="Bunları da sepete ekleyebilirsiniz"
          urunIdleri={[urun.id]}
        />

        <View
          style={{ padding: spacing.l, gap: spacing.xl, marginTop: spacing.s }}
        >
          <ProductReviews urunId={urun.id} ozetGeldi={ozetGeldi} />
          <ProductQuestions urunId={urun.id} />
        </View>

        {benzerlerTemiz.length ? (
          <View>
            <Text
              style={[
                st.bolum,
                {
                  paddingHorizontal: spacing.l,
                  marginBottom: spacing.m,
                  fontSize: 18,
                },
              ]}
            >
              Benzer ürünler
            </Text>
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
          </View>
        ) : null}
      </ScrollView>

      <View style={[st.altBar, { paddingBottom: alt + spacing.s }]}>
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
      </View>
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
    paddingVertical: 7,
  },
  secenekSecili: { borderColor: colors.marka600, backgroundColor: colors.marka50 },
  secenekYazi: { fontSize: 14, color: colors.murekkep800 },
  secenekYaziSecili: { color: colors.marka700, fontWeight: "700" },
  kalp: {
    position: "absolute",
    top: spacing.m,
    right: spacing.m,
    zIndex: 1,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.beyaz + "E6",
    borderWidth: 1,
    borderColor: colors.murekkep100,
    alignItems: "center",
    justifyContent: "center"
  },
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
  marka: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.marka600,
    letterSpacing: 0.5,
  },
  ad: {
    fontSize: 21,
    fontWeight: "600",
    color: colors.murekkep900,
    lineHeight: 27,
  },
  puan: { flexDirection: "row", alignItems: "center", gap: 6 },
  puanYazi: { fontSize: 13, color: colors.murekkep500 },
  fiyat: {
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.8,
    color: colors.murekkep900,
    marginTop: 4,
  },
  stok: { fontSize: 13, color: colors.yesil, fontWeight: "600" },
  magaza: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.m,
    backgroundColor: colors.beyaz,
    borderRadius: radius.l,
    borderWidth: 1,
    borderColor: colors.murekkep100,
    padding: spacing.m,
    marginTop: spacing.s,
  },
  magazaAd: { fontSize: 14, fontWeight: "700", color: colors.murekkep900 },
  magazaAciklama: { fontSize: 12, color: colors.murekkep500 },
  bolum: { fontSize: 15, fontWeight: "600", color: colors.murekkep900 },
  aciklama: { fontSize: 14, color: colors.murekkep700, lineHeight: 21 },
  altBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    gap: spacing.m,
    alignItems: "center",
    backgroundColor: colors.beyaz,
    borderTopWidth: 1,
    borderTopColor: colors.murekkep100,
    paddingHorizontal: spacing.l,
    paddingTop: spacing.s,
  },
  adet: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.murekkep200,
    borderRadius: radius.tam,
    height: 48,
  },
  adetDugme: {
    width: 40,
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
