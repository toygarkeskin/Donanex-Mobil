import { errorMessage } from "@/lib/errors";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { Redirect, useFocusEffect } from "expo-router";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useSession } from "@/features/auth/session";
import { EmptyState, Card, Loading, LoadError } from "@/components/ui";
import { spacing, colors, radius } from "@/theme";

interface Hareket {
  reason: string;
  points: number;
  orderNumber: string;
  createdAt: string;
}

const ETIKET: Record<string, string> = {
  earned: "Kazanıldı",
  reversed: "Geri alındı",
  spent: "Harcandı",
  restored: "Geri verildi"
};

/** Puanlarım (web'deki Hesabım > Puanlarım). */
export default function Puanlar() {
  const { kullanici, hazir } = useSession();
  const [veri, setVeri] = useState<{ balance: number; items: Hareket[] } | null>(null);
  const [hata, setHata] = useState("");

  const yukle = useCallback(() => {
    if (!kullanici) return;
    setHata("");
    api
      .get<{ balance: number; items: Hareket[] }>("/me/loyalty")
      .then((r) => setVeri({ balance: r.balance ?? 0, items: r.items ?? [] }))
      .catch((e) => setHata(errorMessage(e)));
  }, [kullanici]);

  useFocusEffect(yukle);

  if (hazir && !kullanici) return <Redirect href="/giris" />;
  // Okunamayan bakiye "0 puan" diye gösterilmez.
  if (!veri) return hata ? <LoadError baslik="Puanlar yüklenemedi" mesaj={hata} onTekrar={yukle} /> : <Loading />;

  return (
    <FlatList
      data={veri.items}
      keyExtractor={(_, i) => String(i)}
      contentContainerStyle={{ padding: spacing.l, gap: spacing.s }}
      ListHeaderComponent={
        <Card style={{ marginBottom: spacing.s }}>
          <Text style={st.etiket}>Puan bakiyeniz</Text>
          <Text style={st.bakiye}>{veri.balance}</Text>
          <Text style={st.not}>
            Teslim edilen siparişlerinizde her 10 TL için 1 puan kazanırsınız. 1 puan 0,50 TL değerindedir ve siparişin en çok yarısı puanla
            ödenebilir. Puanlar şimdilik uygulamada değil, web sitesindeki ödeme adımında kullanılır; kartlı ödeme açıkken orada da
            kullanılamaz. İptal ve iadede kullanılan puan geri verilir.
          </Text>
          {hata ? <Text style={{ color: colors.kirmizi, marginTop: spacing.s }}>{hata}</Text> : null}
        </Card>
      }
      ListEmptyComponent={
        <EmptyState ikon="ribbon-outline" baslik="Henüz puan hareketi yok" aciklama="Siparişiniz teslim edilince puanınız burada görünür." />
      }
      renderItem={({ item }) => (
        <View style={st.satir}>
          <View style={{ flex: 1 }}>
            <Text style={st.ad}>
              {ETIKET[item.reason] ?? item.reason} · Sipariş {item.orderNumber}
            </Text>
            <Text style={st.tarih}>{formatDate(item.createdAt, false)}</Text>
          </View>
          <Text style={[st.puan, { color: item.points > 0 ? colors.yesil : colors.kirmizi }]}>
            {item.points > 0 ? "+" : ""}
            {item.points}
          </Text>
        </View>
      )}
    />
  );
}

const st = StyleSheet.create({
  etiket: { fontSize: 13, color: colors.murekkep500 },
  bakiye: { fontSize: 40, fontWeight: "700", letterSpacing: -1, color: colors.murekkep900, marginTop: 2 },
  not: { fontSize: 12, color: colors.murekkep500, lineHeight: 17, marginTop: spacing.s },
  satir: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.m,
    backgroundColor: colors.beyaz,
    borderRadius: radius.l,
    padding: spacing.l
  },
  ad: { fontSize: 14, color: colors.murekkep800 },
  tarih: { fontSize: 12, color: colors.murekkep500, marginTop: 2 },
  puan: { fontSize: 16, fontWeight: "600" }
});
