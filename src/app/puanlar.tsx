import { errorMessage } from "@/lib/errors";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { Redirect, useFocusEffect } from "expo-router";
import { api } from "@/lib/api";
import { tarih } from "@/lib/bicim";
import { useOturum } from "@/state/Oturum";
import { Bos, Kart, Yukleniyor } from "@/components/Ui";
import { bosluk, renk } from "@/tema";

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
  const { kullanici, hazir } = useOturum();
  const [veri, setVeri] = useState<{ balance: number; items: Hareket[] } | null>(null);
  const [hata, setHata] = useState("");

  useFocusEffect(
    useCallback(() => {
      if (!kullanici) return;
      api
        .get<{ balance: number; items: Hareket[] }>("/me/loyalty")
        .then((r) => {
          setVeri({ balance: r.balance ?? 0, items: r.items ?? [] });
          setHata("");
        })
        .catch((e) => {
          setHata(errorMessage(e));
          setVeri((o) => o ?? { balance: 0, items: [] });
        });
    }, [kullanici])
  );

  if (hazir && !kullanici) return <Redirect href="/giris" />;
  if (!veri) return <Yukleniyor />;

  return (
    <FlatList
      data={veri.items}
      keyExtractor={(_, i) => String(i)}
      contentContainerStyle={{ padding: bosluk.l, gap: bosluk.s }}
      ListHeaderComponent={
        <Kart style={{ marginBottom: bosluk.s }}>
          <Text style={st.etiket}>Puan bakiyeniz</Text>
          <Text style={st.bakiye}>{veri.balance}</Text>
          <Text style={st.not}>
            Teslim edilen siparişlerinizde her 10 TL için 1 puan kazanırsınız. Ödemede 1 puan 0,50 TL değerindedir; siparişin en çok yarısı puanla
            ödenebilir. İptal ve iadede kullanılan puan geri verilir.
          </Text>
          {hata ? <Text style={{ color: renk.kirmizi, marginTop: bosluk.s }}>{hata}</Text> : null}
        </Kart>
      }
      ListEmptyComponent={
        <Bos ikon="ribbon-outline" baslik="Henüz puan hareketi yok" aciklama="Siparişiniz teslim edilince puanınız burada görünür." />
      }
      renderItem={({ item }) => (
        <View style={st.satir}>
          <View style={{ flex: 1 }}>
            <Text style={st.ad}>
              {ETIKET[item.reason] ?? item.reason} · Sipariş {item.orderNumber}
            </Text>
            <Text style={st.tarih}>{tarih(item.createdAt, false)}</Text>
          </View>
          <Text style={[st.puan, { color: item.points > 0 ? renk.yesil : renk.kirmizi }]}>
            {item.points > 0 ? "+" : ""}
            {item.points}
          </Text>
        </View>
      )}
    />
  );
}

const st = StyleSheet.create({
  etiket: { fontSize: 13, color: renk.murekkep500 },
  bakiye: { fontSize: 34, fontWeight: "600", letterSpacing: -1, color: renk.murekkep900, marginTop: 2 },
  not: { fontSize: 12, color: renk.murekkep500, lineHeight: 17, marginTop: bosluk.s },
  satir: {
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.m,
    backgroundColor: renk.beyaz,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: renk.murekkep100,
    padding: bosluk.m
  },
  ad: { fontSize: 14, color: renk.murekkep800 },
  tarih: { fontSize: 12, color: renk.murekkep500, marginTop: 2 },
  puan: { fontSize: 16, fontWeight: "600" }
});
