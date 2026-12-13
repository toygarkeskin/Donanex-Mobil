import { useCallback } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Redirect, useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/lib/api";
import { TICKET_STATUS, formatDate } from "@/lib/format";
import { useSession } from "@/features/auth/session";
import { EmptyState, Button, Badge, Loading, LoadError } from "@/components/ui";
import { ListFooter, usePaginatedList, type Page } from "@/hooks/use-paginated-list";
import { spacing, radius, colors } from "@/theme";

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
  const { kullanici, hazir } = useSession();
  const getir = useCallback((no: number) => api.get<Page<Talep>>(`/me/tickets?page=${no}`), []);
  const { liste, hata, ekYukleniyor, yenile, devami, tekrarDene } = usePaginatedList(getir);

  // Yeni talep açıp dönüldüğünde liste tazelensin.
  useFocusEffect(
    useCallback(() => {
      if (kullanici) void yenile();
    }, [kullanici, yenile])
  );

  if (hazir && !kullanici) return <Redirect href="/giris" />;
  if (!liste)
    return hata ? <LoadError baslik="Liste yüklenemedi" mesaj={hata} onTekrar={() => void yenile()} /> : <Loading />;

  return (
    <FlatList
      data={liste}
      keyExtractor={(t) => t.id}
      contentContainerStyle={{ padding: spacing.l, gap: spacing.m }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void yenile()} tintColor={colors.marka600} />}
      onEndReached={() => void devami()}
      ListFooterComponent={<ListFooter yukleniyor={ekYukleniyor} hata={hata} onTekrar={tekrarDene} />}
      ListHeaderComponent={
        <Button baslik="Yeni talep" ikon="add" onPress={() => router.push("/destek")} />
      }
      ListEmptyComponent={
        <EmptyState ikon="chatbubbles-outline" baslik="Henüz destek talebiniz yok" aciklama="Bir sorun yaşarsanız destek ekibimize yazabilirsiniz." />
      }
      renderItem={({ item }) => {
        const d = TICKET_STATUS[item.status];
        return (
          <Pressable style={st.kart} onPress={() => router.push(`/talepler/${item.id}`)} accessibilityRole="link">
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={st.no}>{item.reference}</Text>
                <Badge etiket={d?.etiket ?? item.status} ton={d?.ton ?? "bilgi"} />
              </View>
              <Text style={st.konu} numberOfLines={2}>
                {item.subject}
              </Text>
              <Text style={st.kucuk}>{formatDate(item.createdAt, false)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.murekkep300} />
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
    backgroundColor: colors.beyaz,
    borderRadius: radius.l,
    borderWidth: 1,
    borderColor: colors.murekkep100,
    padding: spacing.l
  },
  no: { fontSize: 12, fontWeight: "700", color: colors.murekkep500 },
  konu: { fontSize: 15, fontWeight: "700", color: colors.murekkep900 },
  kucuk: { fontSize: 12, color: colors.murekkep500 }
});
