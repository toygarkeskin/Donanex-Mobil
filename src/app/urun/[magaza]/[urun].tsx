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
import { api, bulunamadi } from "@/lib/api";
import { para, sayi, type Para } from "@/lib/bicim";
import { resim } from "@/lib/sunucu";
import { useSepet } from "@/state/Sepet";
import { useMesaj } from "@/components/Mesaj";
import { useFavori } from "@/state/Favori";
import { Bos, Buton, Kart, Yukleniyor, YuklemeHatasi } from "@/components/Ui";
import { YildizPuan } from "@/components/YildizPuan";
import { OneriSeridi } from "@/components/OneriSeridi";
import { Yorumlar, type YorumOzeti } from "@/components/Yorumlar";
import { Sorular } from "@/components/Sorular";
import { UrunKart, type Urun } from "@/components/UrunKart";
import { bosluk, kose, renk } from "@/tema";

interface UrunDetay extends Urun {
  description?: string | null;
  galleryUrls?: string[];
  storeDescription?: string | null;
  sku?: string | null;
  price: Para;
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
        price: Para;
      }[]
    | null;
}

export default function UrunSayfasi() {
  const { magaza, urun: urunSlug } = useLocalSearchParams<{
    magaza: string;
    urun: string;
  }>();
  const router = useRouter();
  const sepet = useSepet();
  const mesaj = useMesaj();
  const favori = useFavori();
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
  const [ozet, setOzet] = useState<YorumOzeti | null>(null);
  const [benzerler, setBenzerler] = useState<Urun[]>([]);

  const yukle = useCallback(() => {
    setHataMetni("");
    api
      .get<UrunDetay>(`/products/${magaza}/${urunSlug}`)
      .then((u) => {
        setUrun(u);
        setDurum("hazir");
        return api.get<{ items: Urun[] }>(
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
        setDurum((d) => (d === "hazir" ? d : bulunamadi(e) ? "yok" : "hata"));
      });
  }, [magaza, urunSlug]);

  useEffect(() => {
    setDurum("yukleniyor");
    setSira(0);
    setAdet(1);
    yukle();
  }, [yukle]);

  const ozetGeldi = useCallback((o: YorumOzeti | null) => setOzet(o), []);

  if (durum === "yukleniyor") return <Yukleniyor />;
  if (durum === "hata")
    return (
      <YuklemeHatasi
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
      <Bos
        ikon="help-circle-outline"
        baslik="Ürün bulunamadı"
        aciklama="Ürün kaldırılmış ya da satıcı mağazasını kapatmış olabilir."
      >
        <Buton
          baslik="Ürünlere dön"
          onPress={() => router.replace("/urunler")}
        />
      </Bos>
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
        <View style={{ backgroundColor: renk.beyaz }}>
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
              color={favori.var(urun.id) ? renk.kirmizi : renk.murekkep600}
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
                  padding: bosluk.xl,
                }}
              >
                <Image
                  source={resim(item)}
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

        <View style={{ padding: bosluk.l, gap: bosluk.s }}>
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
              <YildizPuan puan={ozet.average} />
              <Text style={st.puanYazi}>
                {sayi(ozet.average)} · {ozet.count} değerlendirme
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
          <Text style={st.fiyat}>{para(urun.price)}</Text>
          <Text style={[st.stok, tukendi && { color: renk.kirmizi }]}>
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
              color={renk.marka600}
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
              color={renk.murekkep300}
            />
          </Pressable>

          {urun.description ? (
            <Kart style={{ marginTop: bosluk.s, gap: 6 }}>
              <Text style={st.bolum}>Ürün açıklaması</Text>
              <Text style={st.aciklama}>{urun.description}</Text>
            </Kart>
          ) : null}
        </View>

        <OneriSeridi
          baslik="Bunları da sepete ekleyebilirsiniz"
          urunIdleri={[urun.id]}
        />

        <View
          style={{ padding: bosluk.l, gap: bosluk.xl, marginTop: bosluk.s }}
        >
          <Yorumlar urunId={urun.id} ozetGeldi={ozetGeldi} />
          <Sorular urunId={urun.id} />
        </View>

        {benzerlerTemiz.length ? (
          <View>
            <Text
              style={[
                st.bolum,
                {
                  paddingHorizontal: bosluk.l,
                  marginBottom: bosluk.m,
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
                paddingHorizontal: bosluk.l,
                gap: bosluk.m,
              }}
              renderItem={({ item }) => <UrunKart urun={item} genislik={156} />}
            />
          </View>
        ) : null}
      </ScrollView>

      <View style={[st.altBar, { paddingBottom: alt + bosluk.s }]}>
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
                color={adet <= 1 ? renk.murekkep300 : renk.murekkep800}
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
                color={adet >= urun.stock ? renk.murekkep300 : renk.murekkep800}
              />
            </Pressable>
          </View>
        ) : null}
        <Buton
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
  eksen: { fontSize: 13, fontWeight: "700", color: renk.murekkep700 },
  secenekler: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  secenek: {
    borderWidth: 1,
    borderColor: renk.murekkep200,
    borderRadius: kose.m,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  secenekSecili: { borderColor: renk.marka600, backgroundColor: renk.marka50 },
  secenekYazi: { fontSize: 14, color: renk.murekkep800 },
  secenekYaziSecili: { color: renk.marka700, fontWeight: "700" },
  kalp: {
    position: "absolute",
    top: bosluk.m,
    right: bosluk.m,
    zIndex: 1,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: renk.beyaz + "E6",
    borderWidth: 1,
    borderColor: renk.murekkep100,
    alignItems: "center",
    justifyContent: "center"
  },
  noktalar: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    paddingBottom: bosluk.m,
  },
  nokta: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: renk.murekkep200,
  },
  noktaAktif: { width: 18, backgroundColor: renk.marka600 },
  marka: {
    fontSize: 12,
    fontWeight: "700",
    color: renk.marka600,
    letterSpacing: 0.5,
  },
  ad: {
    fontSize: 21,
    fontWeight: "600",
    color: renk.murekkep900,
    lineHeight: 27,
  },
  puan: { flexDirection: "row", alignItems: "center", gap: 6 },
  puanYazi: { fontSize: 13, color: renk.murekkep500 },
  fiyat: {
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.8,
    color: renk.murekkep900,
    marginTop: 4,
  },
  stok: { fontSize: 13, color: renk.yesil, fontWeight: "600" },
  magaza: {
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.m,
    backgroundColor: renk.beyaz,
    borderRadius: kose.l,
    borderWidth: 1,
    borderColor: renk.murekkep100,
    padding: bosluk.m,
    marginTop: bosluk.s,
  },
  magazaAd: { fontSize: 14, fontWeight: "700", color: renk.murekkep900 },
  magazaAciklama: { fontSize: 12, color: renk.murekkep500 },
  bolum: { fontSize: 15, fontWeight: "600", color: renk.murekkep900 },
  aciklama: { fontSize: 14, color: renk.murekkep700, lineHeight: 21 },
  altBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    gap: bosluk.m,
    alignItems: "center",
    backgroundColor: renk.beyaz,
    borderTopWidth: 1,
    borderTopColor: renk.murekkep100,
    paddingHorizontal: bosluk.l,
    paddingTop: bosluk.s,
  },
  adet: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: renk.murekkep200,
    borderRadius: kose.tam,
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
    color: renk.murekkep900,
  },
});
