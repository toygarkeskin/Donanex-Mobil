import { errorMessage } from "@/lib/errors";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { Redirect, useFocusEffect } from "expo-router";
import { api } from "@/lib/api";
import { useSession } from "@/features/auth/session";
import { useFavorites } from "@/features/catalog/favorites";
import { EmptyState, Loading } from "@/components/ui";
import { ProductCard, type Product } from "@/features/catalog/product-card";
import { spacing, colors } from "@/theme";

/** Favorilerim (web'deki Hesabım > Favoriler). Kalbi kaldırılan ürün listeden düşer. */
export default function Favoriler() {
  const { kullanici, hazir } = useSession();
  const favori = useFavorites();
  const [liste, setListe] = useState<Product[] | null>(null);
  const [hata, setHata] = useState("");

  const yukle = useCallback(async () => {
    try {
      const r = await api.get<{ items: Product[] }>("/me/favorites");
      setListe(r.items ?? []);
      setHata("");
    } catch (e) {
      setHata(errorMessage(e));
      setListe((o) => o ?? []);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (kullanici) void yukle();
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
      refreshControl={<RefreshControl refreshing={false} onRefresh={yukle} tintColor={colors.marka600} />}
      renderItem={({ item }) => (
        <View style={{ flex: 1, maxWidth: "50%" }}>
          <ProductCard urun={item} />
        </View>
      )}
      ListEmptyComponent={
        <EmptyState
          ikon="heart-outline"
          baslik={hata ? "Favoriler yüklenemedi" : "Henüz favoriniz yok"}
          aciklama={hata || "Beğendiğiniz ürünlerin kalbine dokunun; burada toplanır."}
        />
      }
    />
  );
}
