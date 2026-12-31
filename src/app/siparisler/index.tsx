import { useCallback, useEffect, useRef } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Redirect, useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/lib/api";
import { ORDER_STATUS, formatMoney, formatDate } from "@/lib/format";
import { useSession } from "@/features/auth/session";
import { EmptyState, Button, Badge, Loading, LoadError } from "@/components/ui";
import { ListFooter, usePaginatedList, type Page } from "@/hooks/use-paginated-list";
import { CopyableValue } from "@/components/copyable-value";
import type { Order } from "@/features/orders/order-detail";
import { spacing, radius, colors } from "@/theme";

export default function Siparisler() {
  const router = useRouter();
  const { kullanici, hazir } = useSession();
  const getir = useCallback((no: number) => api.get<Page<Order>>(`/me/orders?page=${no}&pageSize=10`), []);
  const { liste, hata, ekYukleniyor, yenile, devami, tekrarDene } = usePaginatedList(getir);

  useEffect(() => {
    if (kullanici) void yenile();
  }, [kullanici, yenile]);

  // Açılan sipariş bu arada iptal edildiyse ya da ödendiyse liste yenilenir; değişmediyse kaydırma yeri korunur.
  const acilan = useRef<Order | null>(null);
  useFocusEffect(
    useCallback(() => {
      const onceki = acilan.current;
      if (!kullanici || !onceki) return;
      acilan.current = null;
      api
        .get<Order>(`/me/orders/${onceki.orderNumber}`)
        .then((s) => {
          if (s.status !== onceki.status) void yenile();
        })
        .catch(() => {
          /* liste olduğu gibi kalır; aşağı çekerek yenilenebilir */
        });
    }, [kullanici, yenile])
  );

  if (hazir && !kullanici) return <Redirect href="/giris" />;
  if (!liste)
    return hata ? <LoadError baslik="Liste yüklenemedi" mesaj={hata} onTekrar={() => void yenile()} /> : <Loading />;

  return (
    <FlatList
      data={liste}
      keyExtractor={(s) => s.id}
      contentContainerStyle={{ padding: spacing.l, gap: spacing.m }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void yenile()} tintColor={colors.marka600} />}
      onEndReached={() => void devami()}
      ListFooterComponent={<ListFooter yukleniyor={ekYukleniyor} hata={hata} onTekrar={tekrarDene} />}
      ListEmptyComponent={
        <EmptyState ikon="receipt-outline" baslik="Henüz siparişiniz yok" aciklama="Verdiğiniz siparişler burada görünür.">
          <Button baslik="Alışverişe başla" onPress={() => router.replace("/urunler")} />
        </EmptyState>
      }
      renderItem={({ item }) => {
        const d = ORDER_STATUS[item.status];
        const urunSayisi = item.packages?.reduce((t, p) => t + p.items.length, 0) ?? 0;
        return (
          <View style={st.kart}>
            <Pressable
              style={st.satir}
              onPress={() => {
                acilan.current = item;
                router.push(`/siparisler/${item.orderNumber}`);
              }}
              accessibilityRole="link"
            >
              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={st.numara}>{item.orderNumber}</Text>
                  <Badge etiket={d?.etiket ?? item.status} ton={d?.ton ?? "bilgi"} />
                </View>
                <Text style={st.kucuk}>
                  {formatDate(item.placedAt)} · {urunSayisi} ürün · {item.packages?.length ?? 0} paket
                </Text>
                <Text style={st.tutar}>{formatMoney(item.total)}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.murekkep300} />
            </Pressable>
            {item.trackingCode ? <CopyableValue etiket="Takip kodu" deger={item.trackingCode} /> : null}
          </View>
        );
      }}
    />
  );
}

const st = StyleSheet.create({
  satir: { flexDirection: "row", alignItems: "center" },
  kart: {
    gap: spacing.m,
    backgroundColor: colors.beyaz,
    borderRadius: radius.xl,
    padding: spacing.l
  },
  numara: { fontSize: 15, fontWeight: "600", color: colors.murekkep900 },
  kucuk: { fontSize: 12, color: colors.murekkep500 },
  tutar: { fontSize: 16, fontWeight: "600", color: colors.murekkep900 }
});
