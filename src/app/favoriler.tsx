import { errorMessage } from "@/lib/errors";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { Redirect, useFocusEffect } from "expo-router";
import { api } from "@/lib/api";
import { useOturum } from "@/state/Oturum";
import { useFavori } from "@/state/Favori";
import { Bos, Yukleniyor } from "@/components/Ui";
import { UrunKart, type Urun } from "@/components/UrunKart";
import { bosluk, renk } from "@/tema";

/** Favorilerim (web'deki Hesabım > Favoriler). Kalbi kaldırılan ürün listeden düşer. */
export default function Favoriler() {
  const { kullanici, hazir } = useOturum();
  const favori = useFavori();
  const [liste, setListe] = useState<Urun[] | null>(null);
  const [hata, setHata] = useState("");

  const yukle = useCallback(async () => {
    try {
      const r = await api.get<{ items: Urun[] }>("/me/favorites");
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
  if (!liste) return <Yukleniyor />;

  // Kalbi kaldırılan ürün hemen düşsün; sunucuya yeniden sormaya gerek yok.
  const gorunen = liste.filter((u) => favori.var(u.id));

  return (
    <FlatList
      data={gorunen}
      keyExtractor={(u) => u.id}
      numColumns={2}
      columnWrapperStyle={{ gap: bosluk.m }}
      contentContainerStyle={{ padding: bosluk.l, gap: bosluk.m, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={yukle} tintColor={renk.marka600} />}
      renderItem={({ item }) => (
        <View style={{ flex: 1, maxWidth: "50%" }}>
          <UrunKart urun={item} />
        </View>
      )}
      ListEmptyComponent={
        <Bos
          ikon="heart-outline"
          baslik={hata ? "Favoriler yüklenemedi" : "Henüz favoriniz yok"}
          aciklama={hata || "Beğendiğiniz ürünlerin kalbine dokunun; burada toplanır."}
        />
      }
    />
  );
}
