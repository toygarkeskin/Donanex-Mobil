import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { Redirect, Stack, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api, isNotFound, getAccessToken } from "@/lib/api";
import { TICKET_STATUS, formatDate } from "@/lib/format";
import { getServerUrl } from "@/lib/server";
import { ATTACHMENT_MAX_COUNT, formatBytes, pickAttachments, uploadAttachment } from "@/features/support/attachments";
import { useSession } from "@/features/auth/session";
import { useToast } from "@/components/toast";
import { EmptyState, Button, Card, Badge, Loading, LoadError } from "@/components/ui";
import { spacing, radius, colors } from "@/theme";

interface Ek {
  id: string;
  originalName: string;
  contentType: string;
  size: number;
  isStaff?: boolean;
  createdAt: string;
}

interface TalepDetay {
  id: string;
  reference: string;
  subject: string;
  status: string;
  message: string;
  createdAt: string;
  messages?: { id: string; body: string; isStaff: boolean; createdAt: string }[];
  attachments?: Ek[];
}

/**
 * Talep ayrıntısı: ilk mesaj, destek ekibinin yanıtları ve ekler. Kapatılmış
 * talebe ek eklenemiyor (sunucu da reddediyor); düğme o durumda çizilmiyor.
 * Görsel ekler önizleniyor — dosya korumalı, istek erişim jetonuyla gidiyor.
 */
export default function TalepSayfasi() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { kullanici, hazir } = useSession();
  const mesaj = useToast();
  const [talep, setTalep] = useState<TalepDetay | null>(null);
  const [durum, setDurum] = useState<"yukleniyor" | "hazir" | "yok" | "hata">("yukleniyor");
  const [hataMetni, setHataMetni] = useState("");
  const [yukleniyor, setYukleniyor] = useState(false);

  const yukle = useCallback(async () => {
    try {
      setHataMetni("");
      setTalep(await api.get<TalepDetay>(`/me/tickets/${id}`));
      setDurum("hazir");
    } catch (e) {
      setHataMetni(errorMessage(e));
      // Talep zaten yüklüyken (yenileme) gelen geçici hata ekranı boşaltmasın.
      setDurum((d) => (d === "hazir" ? d : isNotFound(e) ? "yok" : "hata"));
    }
  }, [id]);

  // Oturum hazır olmadan istek atılmıyor: doğrudan açılan bağlantıda jeton henüz yok (siparişlerdeki ders).
  useEffect(() => {
    if (kullanici) void yukle();
  }, [kullanici, yukle]);

  if (hazir && !kullanici) return <Redirect href="/giris" />;
  if (durum === "yukleniyor") return <Loading />;
  if (durum === "hata")
    return (
      <LoadError
        baslik="Talep yüklenemedi"
        mesaj={hataMetni}
        onTekrar={() => {
          setDurum("yukleniyor");
          void yukle();
        }}
      />
    );
  if (durum === "yok" || !talep) return <EmptyState ikon="chatbubbles-outline" baslik="Talep bulunamadı" />;

  const d = TICKET_STATUS[talep.status];
  const ekler = talep.attachments ?? [];
  const ekAcik = talep.status !== "closed" && ekler.length < ATTACHMENT_MAX_COUNT;

  async function ekEkle() {
    const { ekler: secilen, hatalar } = await pickAttachments(ATTACHMENT_MAX_COUNT - ekler.length);
    hatalar.forEach((h) => mesaj(h, "hata"));
    if (!secilen.length) return;
    setYukleniyor(true);
    let yuklenen = 0;
    for (const ek of secilen) {
      try {
        await uploadAttachment(talep!.id, ek);
        yuklenen++;
      } catch (e) {
        mesaj(`${ek.ad}: ${errorMessage(e)}`, "hata");
      }
    }
    setYukleniyor(false);
    if (yuklenen) mesaj(`${yuklenen} dosya eklendi.`, "basari");
    await yukle();
  }

  const jeton = getAccessToken();

  return (
    <>
      <Stack.Screen options={{ title: talep.reference }} />
      <ScrollView contentContainerStyle={{ padding: spacing.l, gap: spacing.m }}>
        <Card style={{ gap: 6 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={st.no}>{talep.reference}</Text>
            <Badge etiket={d?.etiket ?? talep.status} ton={d?.ton ?? "bilgi"} />
          </View>
          <Text style={st.konu}>{talep.subject}</Text>
          <Text style={st.kucuk}>{formatDate(talep.createdAt)}</Text>
          <Text style={st.metin}>{talep.message}</Text>
        </Card>

        {talep.messages?.length ? (
          talep.messages.map((m) => (
            <View key={m.id} style={[st.yanit, m.isStaff && st.yanitEkip]}>
              <Text style={st.kucuk}>
                {m.isStaff ? "Destek ekibi" : "Siz"} · {formatDate(m.createdAt)}
              </Text>
              <Text style={st.metin}>{m.body}</Text>
            </View>
          ))
        ) : (
          <Text style={st.kucuk}>Henüz yanıt verilmedi. Yanıt e-posta adresinize de gönderilir.</Text>
        )}

        <Card style={{ gap: spacing.s }}>
          <Text style={st.ekBaslik}>Ekler</Text>
          {ekler.length === 0 ? <Text style={st.kucuk}>Ek yok.</Text> : null}
          {ekler.map((ek) => (
            <View key={ek.id} style={st.ek}>
              {ek.contentType.startsWith("image/") && jeton ? (
                <Image
                  source={{ uri: `${getServerUrl()}/api/me/tickets/${talep.id}/ekler/${ek.id}`, headers: { Authorization: `Bearer ${jeton}` } }}
                  style={st.onizleme}
                  contentFit="cover"
                  // Korumalı dosya diske yazılmasın.
                  cachePolicy="memory"
                  accessibilityLabel={ek.originalName}
                />
              ) : (
                <View style={[st.onizleme, { alignItems: "center", justifyContent: "center" }]}>
                  <Ionicons name="document-text-outline" size={22} color={colors.marka600} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={st.ekAd} numberOfLines={1}>
                  {ek.originalName}
                </Text>
                <Text style={st.kucuk}>
                  {ek.isStaff ? "Destek ekibi · " : ""}
                  {formatBytes(ek.size)} · {formatDate(ek.createdAt, false)}
                </Text>
              </View>
            </View>
          ))}
          {ekler.some((e) => !e.contentType.startsWith("image/")) ? (
            <Text style={st.kucuk}>PDF ekleri web sitesindeki Hesabım › Destek taleplerim bölümünden indirilebilir.</Text>
          ) : null}
          {ekAcik ? (
            <Button baslik="Dosya ekle" tur="ikincil" ikon="attach" kucuk yukleniyor={yukleniyor} onPress={ekEkle} />
          ) : talep.status === "closed" ? (
            <Text style={st.kucuk}>Kapatılmış talebe dosya eklenemez.</Text>
          ) : (
            <Text style={st.kucuk}>Bu talebe en fazla {ATTACHMENT_MAX_COUNT} dosya eklenebilir.</Text>
          )}
        </Card>
      </ScrollView>
    </>
  );
}

const st = StyleSheet.create({
  no: { fontSize: 12, fontWeight: "700", color: colors.murekkep500 },
  konu: { fontSize: 17, fontWeight: "600", color: colors.murekkep900 },
  kucuk: { fontSize: 12, color: colors.murekkep500, lineHeight: 17 },
  metin: { fontSize: 14, color: colors.murekkep800, lineHeight: 21, marginTop: 4 },
  yanit: { backgroundColor: colors.beyaz, borderWidth: 1, borderColor: colors.murekkep100, borderRadius: radius.m, padding: spacing.m },
  yanitEkip: { borderColor: colors.marka200, backgroundColor: colors.marka50 },
  ekBaslik: { fontSize: 14, fontWeight: "700", color: colors.murekkep900 },
  ek: { flexDirection: "row", alignItems: "center", gap: spacing.s },
  onizleme: { width: 48, height: 48, borderRadius: radius.s, backgroundColor: colors.murekkep50 },
  ekAd: { fontSize: 13, fontWeight: "600", color: colors.murekkep800 }
});
