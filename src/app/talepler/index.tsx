import { useCallback } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Redirect, useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/lib/api";
import { TALEP_DURUMU, tarih } from "@/lib/bicim";
import { useOturum } from "@/state/Oturum";
import { Bos, Buton, Rozet, Yukleniyor, YuklemeHatasi } from "@/components/Ui";
import { ListeSonu, useSayfaliListe, type SayfaYaniti } from "@/components/useSayfaliListe";
import { bosluk, kose, renk } from "@/tema";

interface Talep {
  id: string;
  reference: string;
  subject: string;
  status: string;
  createdAt: string;
}

/** Destek taleplerim (web'deki Hesabım > Destek taleplerim). */
export default function Talepler() {
  const router = useRouter();
  const { kullanici, hazir } = useOturum();
  const getir = useCallback((no: number) => api.get<SayfaYaniti<Talep>>(`/me/tickets?page=${no}`), []);
  const { liste, hata, ekYukleniyor, yenile, devami, tekrarDene } = useSayfaliListe(getir);

  // Yeni talep açıp dönüldüğünde liste tazelensin.
  useFocusEffect(
    useCallback(() => {
      if (kullanici) void yenile();
    }, [kullanici, yenile])
  );

  if (hazir && !kullanici) return <Redirect href="/giris" />;
  if (!liste)
    return hata ? <YuklemeHatasi baslik="Liste yüklenemedi" mesaj={hata} onTekrar={() => void yenile()} /> : <Yukleniyor />;

  return (
    <FlatList
      data={liste}
      keyExtractor={(t) => t.id}
      contentContainerStyle={{ padding: bosluk.l, gap: bosluk.m }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void yenile()} tintColor={renk.marka600} />}
      onEndReached={() => void devami()}
      ListFooterComponent={<ListeSonu yukleniyor={ekYukleniyor} hata={hata} onTekrar={tekrarDene} />}
      ListHeaderComponent={
        <Buton baslik="Yeni talep" ikon="add" onPress={() => router.push("/destek")} />
      }
      ListEmptyComponent={
        <Bos ikon="chatbubbles-outline" baslik="Henüz destek talebiniz yok" aciklama="Bir sorun yaşarsanız destek ekibimize yazabilirsiniz." />
      }
      renderItem={({ item }) => {
        const d = TALEP_DURUMU[item.status];
        return (
          <Pressable style={st.kart} onPress={() => router.push(`/talepler/${item.id}`)} accessibilityRole="link">
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={st.no}>{item.reference}</Text>
                <Rozet etiket={d?.etiket ?? item.status} ton={d?.ton ?? "bilgi"} />
              </View>
              <Text style={st.konu} numberOfLines={2}>
                {item.subject}
              </Text>
              <Text style={st.kucuk}>{tarih(item.createdAt, false)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={renk.murekkep300} />
          </Pressable>
        );
      }}
    />
  );
}

const st = StyleSheet.create({
  kart: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: renk.beyaz,
    borderRadius: kose.l,
    borderWidth: 1,
    borderColor: renk.murekkep100,
    padding: bosluk.l
  },
  no: { fontSize: 12, fontWeight: "700", color: renk.murekkep500 },
  konu: { fontSize: 15, fontWeight: "700", color: renk.murekkep900 },
  kucuk: { fontSize: 12, color: renk.murekkep500 }
});
