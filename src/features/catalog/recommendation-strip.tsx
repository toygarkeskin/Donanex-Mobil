import { useEffect, useState } from "react";
import { FlatList, View } from "react-native";
import { api, queryString } from "@/lib/api";
import { SectionHeader } from "@/components/ui";
import { ProductCard, type Product } from "@/features/catalog/product-card";
import { spacing } from "@/theme";

/*
 * "Bunları da sepete ekleyebilirsiniz" şeridi. Sunucu tamamlayıcı
 * kategorilerden öneriyor (mouse için klavye/mousepad/kulaklık, başka mouse
 * değil). Şerit yatay kaydırılıyor; sitede kaç uygun ürün varsa o kadar.
 */
export function RecommendationStrip({ baslik, urunIdleri, adet = 30 }: { baslik: string; urunIdleri: string[]; adet?: number }) {
  const [urunler, setUrunler] = useState<Product[]>([]);
  const anahtar = [...urunIdleri].sort().join(",");

  useEffect(() => {
    let iptal = false;
    api
      // Sunucu "urun" parametresini tekrarlı bekliyor: ?urun=a&urun=b
      .get<{ items: Product[] }>(
        `/oneriler${queryString({ adet })}${anahtar ? anahtar.split(",").map((id) => `&urun=${id}`).join("") : ""}`
      )
      .then((r) => !iptal && setUrunler(r.items ?? []))
      .catch(() => !iptal && setUrunler([]));
    return () => {
      iptal = true;
    };
  }, [anahtar, adet]);

  if (!urunler.length) return null;
  return (
    <View style={{ marginTop: spacing.xl }}>
      <SectionHeader baslik={baslik} />
      <FlatList
        horizontal
        data={urunler}
        keyExtractor={(u) => u.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.l, gap: spacing.m }}
        renderItem={({ item }) => <ProductCard urun={item} genislik={156} />}
        accessibilityLabel={baslik}
      />
    </View>
  );
}
