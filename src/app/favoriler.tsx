import { errorMessage } from "@/lib/errors";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { Redirect, useFocusEffect } from "expo-router";
import { api } from "@/lib/api";
import { useSession } from "@/features/auth/session";
import { useFavorites } from "@/features/catalog/favorites";
import { EmptyState, Loading, LoadError } from "@/components/ui";
import { ProductCard, type Product } from "@/features/catalog/product-card";
import { useGridCellWidth } from "@/hooks/use-grid-cell-width";
import { spacing, colors } from "@/theme";

/** Favorilerim (web'deki Hesabım > Favoriler). Kalbi kaldırılan ürün listeden düşer. */
export default function Favoriler() {
  const { kullanici, hazir } = useSession();
  const favori = useFavorites();
  const hucreEni = useGridCellWidth();
  const { esitle } = favori;
  const [liste, setListe] = useState<Product[] | null>(null);
  const [hata, setHata] = useState("");

  const yukle = useCallback(
    async (vazgecildi: () => boolean = () => false) => {
      try {
        const r = await api.get<{ items: Product[] }>("/me/favorites");
        // Ekrandan çıkıldıysa ya da oturum değiştiyse geç gelen yanıt yazılmaz.
        if (vazgecildi()) return;
        const urunler = r.items ?? [];
        setListe(urunler);
        // Aşağıdaki süzgeç kimlik listesine bakıyor: o da tazelenmeli.
        esitle(urunler.map((u) => u.id));
        setHata("");
      } catch (e) {
        if (vazgecildi()) return;
        setHata(errorMessage(e));
        setListe((o) => o ?? []);
      }
    },
    [esitle]
  );

  useFocusEffect(
    useCallback(() => {
      if (!kullanici) return;
      let vazgec = false;
      void yukle(() => vazgec);
      return () => {
        vazgec = true;
      };
    }, [kullanici, yukle])
  );

  if (hazir && !kullanici) return <Redirect href="/giris" />;
  if (!liste) return <Loading />;

  // Kalbi kaldırılan ürün hemen düşsün; sunucuya yeniden sormaya gerek yok.
  const gorunen = liste.filter((u) => favori.var(u.id));

  return (
    <FlatList
      data={gorunen}
      keyExtractor={(u) => u.id}
      numColumns={2}
      columnWrapperStyle={{ gap: spacing.m }}
      contentContainerStyle={{ padding: spacing.l, gap: spacing.m, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void yukle()} tintColor={colors.marka600} />}
      renderItem={({ item }) => (
        <View style={{ width: hucreEni }}>
          <ProductCard urun={item} />
        </View>
      )}
      ListEmptyComponent={
        hata ? (
          <LoadError baslik="Favoriler yüklenemedi" mesaj={hata} onTekrar={() => void yukle()} />
        ) : (
          <EmptyState
            ikon="heart-outline"
            baslik="Henüz favoriniz yok"
            aciklama="Beğendiğiniz ürünlerin kalbine dokunun; burada toplanır."
          />
        )
      }
    />
  );
}
