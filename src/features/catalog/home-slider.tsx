import { useMemo } from "react";
import { Animated, StyleSheet, Text, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { PressScale, useReducedMotion } from "@/components/motion";
import { useScrollValue } from "@/components/scroll-motion";
import { imageSource } from "@/lib/server";
import { webPathToRoute } from "@/lib/page-content";
import { freshProductListRoute } from "@/lib/product-list-route";
import { spacing, radius, colors } from "@/theme";

export interface Category {
  id: string;
  slug: string;
  name: string;
  productCount: number;
  imageUrl?: string | null;
}

/** Panelden yönetilen, yayındaki ana sayfa banner'ı (GET /api/banners?alan=home_hero). */
export interface Banner {
  id: string;
  eyebrow?: string | null;
  title: string;
  subtitle?: string | null;
  ctaLabel?: string | null;
  targetPath?: string | null;
  imageUrl?: string | null;
  imageMobileUrl?: string | null;
}

/* Web'deki AnaSlider ile aynı metinler. */
const METINLER: Record<string, { baslik: string; alt: string }> = {
  "ekran-karti": { baslik: "Ekran kartlarında yeni sezon", alt: "Oyunda ve tasarımda performansı ikiye katlayın." },
  laptop: { baslik: "Her işe bir dizüstü", alt: "Oyuncudan iş bilgisayarına, tek yerde." },
  klavye: { baslik: "Yazdıkça hissedin", alt: "Mekanik ve oyuncu klavyeleri bir arada." },
  mouse: { baslik: "İsabetli her tık", alt: "Kablosuz, hafif, oyuncu mouse'ları." },
  monitor: { baslik: "Daha geniş, daha akıcı", alt: "Yüksek yenileme hızlı oyuncu monitörleri." },
  kulaklik: { baslik: "Sesin tamamı", alt: "Oyun ve müzik için kulaklıklar." },
  depolama: { baslik: "Hızlı ve geniş depolama", alt: "NVMe SSD'lerle saniyeler içinde açılış." },
  islemci: { baslik: "Sistemin beyni", alt: "Yeni nesil işlemciler." }
};

interface Slayt {
  anahtar: string;
  ust: string;
  baslik: string;
  alt: string;
  gorsel?: string | null;
  kategori?: string;
  hedef?: string | null;
  dugme: string;
}

/**
 * Ana sayfa vitrini: üstte yazı, altta büyük fotoğraf olan yüksek kartlar.
 * Kendiliğinden ilerlemez; kullanıcı kaydırır.
 */
export function HomeSlider({ kategoriler, bannerlar }: { kategoriler: Category[]; bannerlar?: Banner[] }) {
  const router = useRouter();
  const azalt = useReducedMotion();
  const { deger: x, onScroll } = useScrollValue("x");
  const genislik = Math.min(useWindowDimensions().width * 0.82, 340);

  const slaytlar = useMemo<Slayt[]>(() => {
    // Web'deki gibi: yayında banner varsa kategori slaytlarının yerine geçer.
    if (bannerlar?.length) {
      return bannerlar.map((b) => ({
        anahtar: b.id,
        ust: b.eyebrow ?? "",
        baslik: b.title,
        alt: b.subtitle ?? "",
        gorsel: b.imageMobileUrl || b.imageUrl,
        hedef: webPathToRoute(b.targetPath),
        dugme: b.ctaLabel || "İncele"
      }));
    }
    return [...kategoriler]
      .filter((k) => k.imageUrl && k.productCount > 0)
      .sort((a, b) => b.productCount - a.productCount)
      .slice(0, 5)
      .map((k) => ({
        anahtar: k.slug,
        ust: k.name,
        baslik: METINLER[k.slug]?.baslik ?? `${k.name} seçkisi`,
        alt: METINLER[k.slug]?.alt ?? `${k.productCount} ürün, farklı mağazalardan.`,
        gorsel: k.imageUrl,
        kategori: k.slug,
        dugme: `${k.name} ürünleri`
      }));
  }, [bannerlar, kategoriler]);

  const adim = genislik + spacing.m;
  /** Ortadaki kart tam boy; komşuları kaydırdıkça küçülür. */
  const ara = (i: number, outputRange: number[]) =>
    azalt ? undefined : x.interpolate({ inputRange: [(i - 1) * adim, i * adim, (i + 1) * adim], outputRange, extrapolate: "clamp" });

  return (
    <Animated.FlatList
      onScroll={onScroll}
      scrollEventThrottle={16}
      horizontal
      data={slaytlar}
      keyExtractor={(s) => s.anahtar}
      showsHorizontalScrollIndicator={false}
      snapToInterval={adim}
      decelerationRate="fast"
      contentContainerStyle={{ paddingHorizontal: spacing.l, gap: spacing.m }}
      renderItem={({ item, index }) => (
        <Animated.View style={{ transform: [{ scale: ara(index, [0.92, 1, 0.92]) ?? 1 }] }}>
        <PressScale
          style={[st.slayt, { width: genislik }]}
          onPress={() => router.push(freshProductListRoute(item.hedef ?? (item.kategori ? `/urunler?kategori=${item.kategori}` : "/urunler")) as never)}
          accessibilityRole="link"
          accessibilityLabel={`${item.baslik}. ${item.dugme}`}
        >
          {item.ust ? <Text style={st.ust}>{item.ust}</Text> : null}
          <Text style={st.baslik} numberOfLines={3}>
            {item.baslik}
          </Text>
          {item.alt ? (
            <Text style={st.alt} numberOfLines={3}>
              {item.alt}
            </Text>
          ) : null}
          <Animated.View style={[st.gorsel, { transform: [{ translateX: ara(index, [60, 0, -60]) ?? 0 }] }]}>
            {item.gorsel ? <Image source={imageSource(item.gorsel)} style={{ flex: 1 }} contentFit="contain" /> : null}
          </Animated.View>
          <Text style={st.dugme}>{item.dugme} ›</Text>
        </PressScale>
        </Animated.View>
      )}
    />
  );
}

const st = StyleSheet.create({
  slayt: { height: 420, backgroundColor: colors.beyaz, borderRadius: radius.xl, padding: spacing.xl, overflow: "hidden" },
  ust: { color: colors.murekkep500, fontSize: 13, fontWeight: "600", marginBottom: 4 },
  baslik: { color: colors.murekkep900, fontSize: 28, fontWeight: "700", letterSpacing: -0.8, lineHeight: 32 },
  alt: { color: colors.murekkep700, fontSize: 15, lineHeight: 21, marginTop: 8 },
  gorsel: { flex: 1, marginVertical: spacing.l },
  dugme: { color: colors.marka700, fontSize: 16, fontWeight: "600" }
});
