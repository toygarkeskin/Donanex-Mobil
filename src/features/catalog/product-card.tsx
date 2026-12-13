import { errorMessage } from "@/lib/errors";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { formatMoney, type Money } from "@/lib/format";
import { imageSource } from "@/lib/server";
import { useCart } from "@/features/cart/cart";
import { useToast } from "@/components/toast";
import { useFavorites } from "@/features/catalog/favorites";
import { radius, colors } from "@/theme";

export interface Product {
  id: string;
  slug: string;
  name: string;
  imageUrl?: string | null;
  previewUrls?: string[];
  stock: number;
  price: Money;
  storeSlug: string;
  storeName: string;
  categoryName?: string;
  categorySlug?: string;
  brandName?: string | null;
  brandSlug?: string | null;
  publishedAt?: string | null;
}

/**
 * Izgara kartı. Web'de fare kartın üstünde gezince fotoğraf değişiyordu;
 * dokunmatik ekranda "üstünde gezinme" yok, bu yüzden kartın sol/sağ
 * yarısına kısa dokunuş değil — uzun basış fotoğrafı değiştiriyor, kısa
 * dokunuş ürünü açıyor (kaydırmayla karışmasın diye).
 */
export function ProductCard({ urun, genislik }: { urun: Product; genislik?: number }) {
  const router = useRouter();
  const sepet = useCart();
  const mesaj = useToast();
  const favori = useFavorites();
  const favoride = favori.var(urun.id);
  const [ekleniyor, setEkleniyor] = useState(false);
  const [sira, setSira] = useState(0);

  const gorseller = urun.previewUrls?.length ? urun.previewUrls : urun.imageUrl ? [urun.imageUrl] : [];
  const tukendi = urun.stock <= 0;

  async function ekle() {
    setEkleniyor(true);
    try {
      await sepet.ekle(urun.id);
      mesaj(`${urun.name} sepete eklendi.`, "basari");
    } catch (e) {
      mesaj(errorMessage(e), "hata");
    } finally {
      setEkleniyor(false);
    }
  }

  return (
    <Pressable
      style={({ pressed }) => [st.kart, genislik ? { width: genislik } : { flex: 1 }, pressed && { opacity: 0.92 }]}
      onPress={() => router.push(`/urun/${urun.storeSlug}/${urun.slug}`)}
      onLongPress={() => gorseller.length > 1 && setSira((sira + 1) % gorseller.length)}
      accessibilityRole="link"
      accessibilityLabel={`${urun.name}, ${formatMoney(urun.price)}`}
      accessibilityHint={gorseller.length > 1 ? "Basılı tutarak diğer fotoğrafı görebilirsiniz" : undefined}
    >
      <View style={st.gorselKap}>
        <Image source={imageSource(gorseller[sira])} style={st.gorsel} contentFit="contain" />
        {gorseller.length > 1 ? (
          <View style={st.cizgiler}>
            {gorseller.map((_, i) => (
              <View key={i} style={[st.cizgi, { backgroundColor: i === sira ? colors.marka600 : colors.murekkep200 }]} />
            ))}
          </View>
        ) : null}
        <Pressable
          onPress={() => void favori.degistir(urun.id)}
          style={st.kalp}
          accessibilityRole="button"
          accessibilityLabel={favoride ? `${urun.name} favorilerden çıkar` : `${urun.name} favorilere ekle`}
          accessibilityState={{ selected: favoride }}
          hitSlop={8}
        >
          <Ionicons name={favoride ? "heart" : "heart-outline"} size={18} color={favoride ? colors.kirmizi : colors.murekkep600} />
        </Pressable>
        {tukendi ? (
          <View style={st.tukendi}>
            <Text style={st.tukendiYazi}>Tükendi</Text>
          </View>
        ) : null}
      </View>
      <View style={st.govde}>
        <Text style={st.magaza} numberOfLines={1}>
          {urun.storeName}
        </Text>
        <Text style={st.ad} numberOfLines={2}>
          {urun.name}
        </Text>
        <View style={st.alt}>
          <Text style={st.fiyat}>{formatMoney(urun.price)}</Text>
          {!tukendi ? (
            <Pressable
              onPress={ekle}
              disabled={ekleniyor}
              style={({ pressed }) => [st.ekle, (pressed || ekleniyor) && { opacity: 0.6 }]}
              accessibilityRole="button"
              accessibilityLabel={`${urun.name} sepete ekle`}
              hitSlop={8}
            >
              <Ionicons name={ekleniyor ? "hourglass-outline" : "add"} size={20} color={colors.beyaz} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  kart: {
    backgroundColor: colors.beyaz,
    borderRadius: radius.l,
    borderWidth: 1,
    borderColor: colors.murekkep100,
    padding: 6
  },
  gorselKap: { aspectRatio: 1, backgroundColor: colors.urun, borderRadius: radius.m, padding: 10, overflow: "hidden" },
  gorsel: { flex: 1 },
  cizgiler: { position: "absolute", bottom: 6, left: 12, right: 12, flexDirection: "row", gap: 3 },
  cizgi: { flex: 1, height: 3, borderRadius: 2 },
  kalp: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.beyaz + "E6",
    alignItems: "center",
    justifyContent: "center"
  },
  tukendi: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: colors.murekkep800,
    borderRadius: radius.tam,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  tukendiYazi: { color: colors.beyaz, fontSize: 11, fontWeight: "700" },
  govde: { paddingHorizontal: 6, paddingTop: 10, paddingBottom: 4, gap: 3, flex: 1 },
  magaza: { fontSize: 11, color: colors.murekkep500 },
  ad: { fontSize: 14, fontWeight: "600", color: colors.murekkep900, minHeight: 36, lineHeight: 18 },
  alt: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
  fiyat: { fontSize: 16, fontWeight: "600", letterSpacing: -0.3, color: colors.murekkep900, flexShrink: 1 },
  ekle: {
    width: 36,
    height: 36,
    borderRadius: radius.tam,
    backgroundColor: colors.marka600,
    alignItems: "center",
    justifyContent: "center"
  }
});
