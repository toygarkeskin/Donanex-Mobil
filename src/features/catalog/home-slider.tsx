import { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { imageSource } from "@/lib/server";
import { toUpperCaseTr } from "@/lib/format";
import { webPathToRoute } from "@/lib/page-content";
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

/* Web'deki AnaSlider ile aynı metinler: iki tarafta aynı vitrin. */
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
 * Ana sayfa vitrini: canlı kategorilerden slaytlar, 6 sn'de bir kendiliğinden
 * ilerliyor. Kullanıcı kaydırınca ya da "hareketi azalt" açıksa otomatik
 * ilerleme duruyor.
 */
export function HomeSlider({ kategoriler, urunSayisi, magazaSayisi, bannerlar }: { kategoriler: Category[]; urunSayisi?: number; magazaSayisi?: number; bannerlar?: Banner[] }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const genislik = Math.min(width, 720) - spacing.l * 2;
  const liste = useRef<FlatList<Slayt>>(null);
  const [sira, setSira] = useState(0);
  const [durdu, setDurdu] = useState(false);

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
    const kat = [...kategoriler]
      .filter((k) => k.imageUrl && k.productCount > 0)
      .sort((a, b) => b.productCount - a.productCount)
      .slice(0, 4)
      .map((k) => ({
        anahtar: k.slug,
        ust: k.name,
        baslik: METINLER[k.slug]?.baslik ?? `${k.name} seçkisi`,
        alt: METINLER[k.slug]?.alt ?? `${k.productCount} ürün, farklı mağazalardan.`,
        gorsel: k.imageUrl,
        kategori: k.slug,
        dugme: `${k.name} ürünleri`
      }));
    return [
      {
        anahtar: "genel",
        ust: "Donanex",
        baslik: "Birden çok mağaza, tek sepet, tek ödeme.",
        alt:
          urunSayisi && magazaSayisi
            ? `${magazaSayisi} mağazadan ${urunSayisi} ürün. Üye olmadan da sipariş verebilirsiniz.`
            : "Gezmek ve sepete eklemek için üye olmanıza gerek yok.",
        gorsel: kat[0]?.gorsel ?? null,
        dugme: "Ürünleri keşfet"
      },
      ...kat
    ];
  }, [bannerlar, kategoriler, urunSayisi, magazaSayisi]);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((azalt) => azalt && setDurdu(true)).catch(() => {});
  }, []);

  useEffect(() => {
    if (durdu || slaytlar.length < 2) return;
    const zaman = setInterval(() => {
      setSira((onceki) => {
        const sonraki = (onceki + 1) % slaytlar.length;
        liste.current?.scrollToOffset({ offset: sonraki * (genislik + spacing.m), animated: true });
        return sonraki;
      });
    }, 6000);
    return () => clearInterval(zaman);
  }, [durdu, slaytlar.length, genislik]);

  return (
    <View>
      <FlatList
        ref={liste}
        horizontal
        data={slaytlar}
        keyExtractor={(s) => s.anahtar}
        showsHorizontalScrollIndicator={false}
        snapToInterval={genislik + spacing.m}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: spacing.l, gap: spacing.m }}
        onScrollBeginDrag={() => setDurdu(true)}
        onMomentumScrollEnd={(e) => setSira(Math.round(e.nativeEvent.contentOffset.x / (genislik + spacing.m)))}
        renderItem={({ item }) => (
          <Pressable
            style={[st.slayt, { width: genislik }]}
            onPress={() => router.push((item.hedef ?? (item.kategori ? `/urunler?kategori=${item.kategori}` : "/urunler")) as never)}
            accessibilityRole="link"
            accessibilityLabel={`${item.baslik}. ${item.dugme}`}
          >
            <View style={{ flex: 1, gap: 6 }}>
              {item.ust ? <Text style={st.ust}>{toUpperCaseTr(item.ust)}</Text> : null}
              <Text style={st.baslik} numberOfLines={3}>
                {item.baslik}
              </Text>
              {item.alt ? (
                <Text style={st.alt} numberOfLines={3}>
                  {item.alt}
                </Text>
              ) : null}
              <View style={st.dugme}>
                <Text style={st.dugmeYazi}>{item.dugme} →</Text>
              </View>
            </View>
            {item.gorsel ? (
              <View style={st.gorselKap}>
                <Image source={imageSource(item.gorsel)} style={{ flex: 1 }} contentFit="contain" />
              </View>
            ) : null}
          </Pressable>
        )}
      />
      <View style={st.noktalar} accessibilityElementsHidden>
        {slaytlar.map((s, i) => (
          <View key={s.anahtar} style={[st.nokta, i === sira && st.noktaAktif]} />
        ))}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  slayt: {
    backgroundColor: colors.gece,
    borderRadius: radius.xl,
    padding: 20,
    minHeight: 200,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.m,
    overflow: "hidden"
  },
  ust: { color: colors.marka200, fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  baslik: { color: colors.beyaz, fontSize: 23, fontWeight: "700", letterSpacing: -0.6, lineHeight: 27 },
  alt: { color: colors.murekkep300, fontSize: 13, lineHeight: 18 },
  dugme: {
    alignSelf: "flex-start",
    marginTop: 8,
    backgroundColor: colors.marka600,
    borderRadius: radius.s,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  dugmeYazi: { color: colors.beyaz, fontWeight: "700", fontSize: 13 },
  gorselKap: { width: 108, height: 108, backgroundColor: colors.beyaz, borderRadius: radius.m, padding: 8 },
  noktalar: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 10 },
  nokta: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.murekkep300 },
  noktaAktif: { width: 18, backgroundColor: colors.marka600 }
});
