import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/lib/api";
import { mergeById } from "@/lib/merge-by-id";
import { formatDate } from "@/lib/format";
import { useSession } from "@/features/auth/session";
import { useToast } from "@/components/toast";
import { Field, Button, Card, Notice } from "@/components/ui";
import { spacing, colors } from "@/theme";

interface Yanit {
  id: string;
  body: string;
  authorName: string;
  createdAt: string;
}
interface Soru {
  id: string;
  body: string;
  authorName: string;
  createdAt: string;
  answers?: Yanit[];
}
interface Sayfa {
  items: Soru[];
  total: number;
  page: number;
  pages: number;
}

/**
 * Ürün soru-cevap. Soruyu giriş yapmış herkes soruyor; yanıtı satıcı web
 * panelinden ya da sitenin ürün sayfasından veriyor. Yanıt gelince soran
 * kişiye bildirim ve e-posta gidiyor.
 */
export function ProductQuestions({ urunId }: { urunId: string }) {
  const router = useRouter();
  const { kullanici } = useSession();
  const mesaj = useToast();
  const [sayfa, setSayfa] = useState<Sayfa | null>(null);
  /** Yüklenemeyen sayfanın numarası; "Tekrar dene" aynı sayfayı ister. */
  const [yukHata, setYukHata] = useState<number | null>(null);
  const [metin, setMetin] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);

  const yukle = useCallback(
    async (no = 1) => {
      try {
        const yeni = await api.get<Sayfa>(`/urunler/${urunId}/sorular?page=${no}&pageSize=5`);
        setSayfa((onceki) => (no === 1 || !onceki ? yeni : { ...yeni, items: mergeById(onceki.items, yeni.items) }));
        setYukHata(null);
      } catch {
        setYukHata(no);
      }
    },
    [urunId]
  );

  useEffect(() => {
    void yukle(1);
  }, [yukle]);

  async function sor() {
    if (metin.trim().length < 5) return mesaj("Soru en az 5 karakter olmalı.", "hata");
    setGonderiliyor(true);
    try {
      const soru = await api.post<Soru>(`/urunler/${urunId}/sorular`, { body: metin });
      setSayfa((s) => (s ? { ...s, items: [soru, ...s.items], total: s.total + 1 } : s));
      setMetin("");
      mesaj("Sorunuz satıcıya iletildi. Yanıtlanınca haber vereceğiz.", "basari");
    } catch (e) {
      mesaj(errorMessage(e), "hata");
    } finally {
      setGonderiliyor(false);
    }
  }

  return (
    <View style={{ gap: spacing.m }}>
      <Text style={st.baslik} accessibilityRole="header">
        Soru & cevap {sayfa?.total ? `(${sayfa.total})` : ""}
      </Text>

      {kullanici ? (
        <Card style={{ gap: spacing.s }}>
          <Field etiket="Satıcıya sorunuz" value={metin} onChangeText={setMetin} maxLength={1000} placeholder="Bu ürün hakkında bir soru sorun…" multiline />
          <Button baslik="Soru sor" yukleniyor={gonderiliyor} onPress={sor} />
        </Card>
      ) : (
        <Card style={st.giris}>
          <Text style={{ flex: 1, color: colors.murekkep600 }}>Satıcıya soru sormak için giriş yapın.</Text>
          <Button kucuk tur="ikincil" baslik="Giriş yap" onPress={() => router.push("/giris")} />
        </Card>
      )}

      {yukHata !== null ? (
        <View style={{ gap: spacing.s }}>
          <Notice ton="kotu">Sorular yüklenemedi.</Notice>
          <Button tur="ikincil" kucuk baslik="Tekrar dene" onPress={() => void yukle(yukHata)} />
        </View>
      ) : null}

      {sayfa && !sayfa.items.length ? <Text style={st.bos}>Bu ürün hakkında henüz soru sorulmadı.</Text> : null}

      {sayfa?.items.map((soru) => (
        <Card key={soru.id} style={{ gap: 10 }}>
          <View style={st.satir}>
            <View style={[st.ikon, { backgroundColor: colors.murekkep100 }]}>
              <Text style={{ fontWeight: "600", color: colors.murekkep600, fontSize: 12 }}>S</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.soru}>{soru.body}</Text>
              <Text style={st.kucuk}>
                {soru.authorName} · {formatDate(soru.createdAt, false)}
              </Text>
            </View>
          </View>
          {soru.answers?.length ? (
            soru.answers.map((y) => (
              <View key={y.id} style={[st.satir, st.yanit]}>
                <View style={[st.ikon, { backgroundColor: colors.marka50 }]}>
                  <Ionicons name="storefront-outline" size={13} color={colors.marka600} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={st.yanitYazi}>{y.body}</Text>
                  <Text style={st.kucuk}>
                    <Text style={{ color: colors.marka600, fontWeight: "700" }}>{y.authorName}</Text> · {formatDate(y.createdAt, false)}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={[st.kucuk, { paddingLeft: 38 }]}>Satıcının yanıtı bekleniyor.</Text>
          )}
        </Card>
      ))}

      {sayfa && sayfa.page < sayfa.pages ? (
        <Button tur="ikincil" baslik={`Daha fazla soru (${sayfa.total - sayfa.items.length})`} onPress={() => yukle(sayfa.page + 1)} />
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  baslik: { fontSize: 22, fontWeight: "700", letterSpacing: -0.4, color: colors.murekkep900 },
  giris: { flexDirection: "row", alignItems: "center", gap: spacing.s },
  bos: { color: colors.murekkep500, fontSize: 14 },
  satir: { flexDirection: "row", gap: 10 },
  ikon: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  soru: { fontSize: 14, fontWeight: "600", color: colors.murekkep800 },
  yanit: { borderTopWidth: 1, borderTopColor: colors.murekkep100, paddingTop: 10, paddingLeft: 8 },
  yanitYazi: { fontSize: 14, color: colors.murekkep700, lineHeight: 20 },
  kucuk: { fontSize: 12, color: colors.murekkep500, marginTop: 2 }
});
