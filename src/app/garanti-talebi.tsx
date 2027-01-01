import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { api, isNotFound } from "@/lib/api";
import { warrantyQuantity, formatDate } from "@/lib/format";
import { imageSource } from "@/lib/server";
import { useSession } from "@/features/auth/session";
import { useToast } from "@/components/toast";
import { Field, EmptyState, Button, Card, Notice, Loading, LoadError } from "@/components/ui";
import type { Order } from "@/features/orders/order-detail";
import { spacing, radius, colors } from "@/theme";

/**
 * Garanti (arıza) bildirimi — web'deki pencereyle aynı kurallar: tek ürün,
 * adet, en az 10 karakterlik arıza açıklaması. Sunucu aynı kuralları uygular.
 */
export default function GarantiTalebiEkrani() {
  const { no, paket: paketId } = useLocalSearchParams<{ no: string; paket: string }>();
  const { kullanici, hazir } = useSession();
  const router = useRouter();
  const mesaj = useToast();
  const [siparis, setSiparis] = useState<Order | null>(null);
  const [yok, setYok] = useState(false);
  const [yuklemeHatasi, setYuklemeHatasi] = useState<string | null>(null);
  const [urun, setUrun] = useState("");
  const [adet, setAdet] = useState(1);
  const [aciklama, setAciklama] = useState("");
  const [hata, setHata] = useState("");
  const [gidiyor, setGidiyor] = useState(false);

  const yukle = useCallback(() => {
    setYuklemeHatasi(null);
    api
      .get<Order>(`/me/orders/${encodeURIComponent(no)}`)
      .then(setSiparis)
      .catch((e) => (isNotFound(e) ? setYok(true) : setYuklemeHatasi(errorMessage(e))));
  }, [no]);

  useEffect(() => {
    if (kullanici) yukle();
  }, [kullanici, yukle]);

  const paket = siparis?.packages.find((p) => p.id === paketId) ?? null;
  const kalemler = useMemo(
    () => (paket ? paket.items.map((i) => ({ ...i, enFazla: warrantyQuantity(paket, i.productId) })).filter((i) => i.enFazla > 0) : []),
    [paket]
  );

  useEffect(() => {
    if (kalemler.length === 1) setUrun(kalemler[0].productId);
  }, [kalemler]);

  if (hazir && !kullanici) return <Redirect href="/giris" />;
  if (yuklemeHatasi !== null) return <LoadError baslik="Sipariş yüklenemedi" mesaj={yuklemeHatasi} onTekrar={yukle} />;
  if (yok || (siparis && !paket)) return <EmptyState ikon="construct-outline" baslik="Paket bulunamadı" />;
  if (!siparis || !paket) return <Loading />;

  const secili = kalemler.find((i) => i.productId === urun) ?? null;

  async function gonder() {
    setHata("");
    if (!secili) return setHata("Arızalı ürünü seçin.");
    if (aciklama.trim().length < 10) return setHata("Arızayı en az 10 karakterle anlatın.");
    setGidiyor(true);
    try {
      const r = await api.post<{ message: string }>("/me/warranty-claims", {
        packageId: paketId,
        productId: secili.productId,
        quantity: Math.min(adet, secili.enFazla),
        description: aciklama.trim()
      });
      mesaj(r.message, "basari");
      router.back();
    } catch (e) {
      setHata(errorMessage(e));
    } finally {
      setGidiyor(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: spacing.l, gap: spacing.l }} keyboardShouldPersistTaps="handled">
        <Text style={st.kucuk}>
          {siparis.orderNumber} · {paket.storeName}
          {paket.warrantyUntil ? ` · Garanti bitişi ${formatDate(paket.warrantyUntil, false)}` : ""}
        </Text>

        <Card style={{ gap: spacing.s }}>
          <Text style={st.baslik}>Arızalı ürün</Text>
          {kalemler.map((i) => {
            const secildi = urun === i.productId;
            return (
              <Pressable
                key={i.productId}
                accessibilityRole="radio"
                accessibilityState={{ checked: secildi }}
                onPress={() => {
                  setUrun(i.productId);
                  setAdet(1);
                }}
                style={[st.secenek, secildi && st.secenekSecili]}
              >
                <Ionicons name={secildi ? "radio-button-on" : "radio-button-off"} size={18} color={secildi ? colors.marka600 : colors.murekkep400} />
                <View style={st.gorsel}>{i.imageUrl ? <Image source={imageSource(i.imageUrl)} style={{ flex: 1 }} contentFit="contain" /> : null}</View>
                <Text style={st.ad} numberOfLines={2}>
                  {i.name}
                </Text>
              </Pressable>
            );
          })}
          {secili && secili.enFazla > 1 ? (
            <View style={st.adetSatiri}>
              <Text style={st.ad}>Adet</Text>
              <View style={st.sayac}>
                <Pressable accessibilityRole="button" accessibilityLabel="Bir azalt" disabled={adet <= 1} onPress={() => setAdet(adet - 1)} style={st.sayacTus}>
                  <Ionicons name="remove" size={18} color={adet <= 1 ? colors.murekkep300 : colors.murekkep800} />
                </Pressable>
                <Text style={st.sayacYazi}>{adet}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Bir artır"
                  disabled={adet >= secili.enFazla}
                  onPress={() => setAdet(adet + 1)}
                  style={st.sayacTus}
                >
                  <Ionicons name="add" size={18} color={adet >= secili.enFazla ? colors.murekkep300 : colors.murekkep800} />
                </Pressable>
              </View>
            </View>
          ) : null}
        </Card>

        <Card style={{ gap: spacing.s }}>
          <Field
            etiket="Arıza"
            ipucu="Ne zaman ve nasıl ortaya çıktığını yazın (en az 10 karakter)."
            value={aciklama}
            onChangeText={setAciklama}
            multiline
            maxLength={2000}
          />
        </Card>

        <Notice ton="bilgi">
          Mağaza talebi kabul edince ürünü faturasıyla gönderirsiniz. İnceleme sonucunda ürün onarılır, yenisiyle
          değiştirilir ya da ücreti iade edilir. Kabulden önce kargoya vermeyin.
        </Notice>
        {hata ? <Notice ton="kotu">{hata}</Notice> : null}
        <Button baslik="Talebi gönder" yukleniyor={gidiyor} disabled={!secili} onPress={gonder} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  baslik: { fontSize: 20, fontWeight: "700", letterSpacing: -0.4, color: colors.murekkep900 },
  kucuk: { fontSize: 12, color: colors.murekkep500 },
  ad: { fontSize: 13, fontWeight: "600", color: colors.murekkep800, flexShrink: 1 },
  gorsel: { width: 40, height: 40, borderRadius: radius.s, backgroundColor: colors.beyaz, borderWidth: 1, borderColor: colors.murekkep100, padding: 3 },
  secenek: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: colors.murekkep100,
    borderRadius: radius.s,
    padding: spacing.s,
    minHeight: 48
  },
  secenekSecili: { borderColor: colors.marka600, backgroundColor: colors.marka50 },
  adetSatiri: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sayac: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: colors.murekkep200, borderRadius: radius.s },
  sayacTus: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  sayacYazi: { minWidth: 22, textAlign: "center", fontWeight: "700", color: colors.murekkep900 }
});
