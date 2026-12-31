import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Redirect, Stack, useRouter } from "expo-router";
import { api } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { useSession } from "@/features/auth/session";
import { useToast } from "@/components/toast";
import { EmptyState, Loading, LoadError } from "@/components/ui";
import { spacing, radius, colors } from "@/theme";

interface Bildirim {
  id: string;
  title: string;
  body?: string | null;
  url?: string | null;
  readAt?: string | null;
  createdAt: string;
}

/** Hesap bölümünün ve desteğin ekranları; web'de /hesabim da Siparişlerim'i açar. */
const HESAP_EKRANLARI: Record<string, string> = {
  "/hesabim": "/siparisler",
  "/hesabim/siparisler": "/siparisler",
  "/hesabim/talepler": "/talepler",
  "/hesabim/ayarlar": "/ayarlar",
  "/hesabim/guvenlik": "/guvenlik",
  "/hesabim/magaza-basvurusu": "/magaza-basvurusu",
  "/hesabim/favoriler": "/favoriler",
  "/destek": "/destek"
};

/*
 * Bildirimlerdeki adresler web sitesinin adresleri. Uygulamada karşılığı
 * olanlar uygulama ekranına çevriliyor; olmayanlar (ör. mağaza paneli)
 * yalnızca okundu işaretleniyor.
 */
function uygulamaAdresi(url?: string | null): string | null {
  if (!url) return null;
  const yol = url.split("#")[0];
  let m = yol.match(/^\/urunler\/([^/]+)\/([^/?]+)/);
  if (m) return `/urun/${m[1]}/${m[2]}`;
  m = yol.match(/\/siparisler\/([^/?]+)$/);
  if (m && yol.startsWith("/hesabim")) return `/siparisler/${m[1]}`;
  return HESAP_EKRANLARI[yol] ?? null;
}

export default function Bildirimler() {
  const router = useRouter();
  const mesaj = useToast();
  const { kullanici, hazir } = useSession();
  const [liste, setListe] = useState<Bildirim[] | null>(null);
  const [okunmamis, setOkunmamis] = useState(0);
  const [hata, setHata] = useState("");

  const yukle = useCallback(async () => {
    setHata("");
    try {
      const r = await api.get<{ items: Bildirim[]; unread: number }>("/me/notifications");
      setListe(r.items ?? []);
      setOkunmamis(r.unread ?? 0);
    } catch (e) {
      setHata(errorMessage(e));
      mesaj(errorMessage(e), "hata");
    }
  }, [mesaj]);

  useEffect(() => {
    if (kullanici) void yukle();
  }, [kullanici, yukle]);

  async function ac(b: Bildirim) {
    if (!b.readAt) {
      api.post(`/me/notifications/${b.id}/read`).catch(() => {});
      setListe((l) => l?.map((x) => (x.id === b.id ? { ...x, readAt: new Date().toISOString() } : x)) ?? l);
      setOkunmamis((n) => Math.max(0, n - 1));
    }
    const hedef = uygulamaAdresi(b.url);
    if (hedef) router.push(hedef as any);
  }

  async function hepsiOkundu() {
    try {
      await api.post("/me/notifications/read-all");
      await yukle();
    } catch (e) {
      mesaj(errorMessage(e), "hata");
    }
  }

  if (hazir && !kullanici) return <Redirect href="/giris" />;
  if (!liste)
    return hata ? <LoadError baslik="Bildirimler yüklenemedi" mesaj={hata} onTekrar={() => void yukle()} /> : <Loading />;

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: okunmamis
            ? () => (
                <Pressable onPress={hepsiOkundu} style={{ paddingHorizontal: spacing.s }} hitSlop={8} accessibilityRole="button">
                  <Text style={{ color: colors.marka600, fontWeight: "700" }}>Tümü okundu</Text>
                </Pressable>
              )
            : undefined
        }}
      />
      <FlatList
        data={liste}
        contentContainerStyle={{ padding: spacing.l, gap: spacing.s }}
        keyExtractor={(b) => b.id}
        refreshControl={<RefreshControl refreshing={false} onRefresh={yukle} tintColor={colors.marka600} />}
        ListEmptyComponent={<EmptyState ikon="notifications-outline" baslik="Bildirim yok" aciklama="Sipariş, kargo ve soru yanıtları burada görünür." />}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => ac(item)}
            style={({ pressed }) => [st.satir, !item.readAt && st.okunmamis, pressed && { opacity: 0.8 }]}
            accessibilityRole="button"
            accessibilityLabel={`${item.readAt ? "" : "Okunmamış. "}${item.title}`}
          >
            {!item.readAt ? <View style={st.nokta} /> : <View style={{ width: 8 }} />}
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[st.baslik, !item.readAt && { fontWeight: "600" }]}>{item.title}</Text>
              {item.body ? <Text style={st.govde}>{item.body}</Text> : null}
              <Text style={st.zaman}>{timeAgo(item.createdAt)}</Text>
            </View>
          </Pressable>
        )}
      />
    </>
  );
}

const st = StyleSheet.create({
  satir: {
    flexDirection: "row",
    gap: spacing.m,
    padding: spacing.l,
    backgroundColor: colors.beyaz,
    borderRadius: radius.l,
    alignItems: "flex-start"
  },
  okunmamis: { backgroundColor: colors.marka50 },
  nokta: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.marka600, marginTop: 6 },
  baslik: { fontSize: 15, fontWeight: "600", color: colors.murekkep900 },
  govde: { fontSize: 14, color: colors.murekkep600, lineHeight: 20 },
  zaman: { fontSize: 12, color: colors.murekkep500 }
});
