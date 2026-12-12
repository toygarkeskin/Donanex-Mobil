import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { api, bulunamadi } from "@/lib/api";
import { garantiAdet, tarih } from "@/lib/bicim";
import { resim } from "@/lib/sunucu";
import { useOturum } from "@/state/Oturum";
import { useMesaj } from "@/components/Mesaj";
import { Alan, Bos, Buton, Kart, Uyari, Yukleniyor, YuklemeHatasi } from "@/components/Ui";
import type { Siparis } from "@/components/SiparisDetay";
import { bosluk, kose, renk } from "@/tema";

/**
 * Garanti (arıza) bildirimi — web'deki pencereyle aynı kurallar: tek ürün,
 * adet, en az 10 karakterlik arıza açıklaması. Sunucu aynı kuralları uygular.
 */
export default function GarantiTalebiEkrani() {
  const { no, paket: paketId } = useLocalSearchParams<{ no: string; paket: string }>();
  const { kullanici, hazir } = useOturum();
  const router = useRouter();
  const mesaj = useMesaj();
  const [siparis, setSiparis] = useState<Siparis | null>(null);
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
      .get<Siparis>(`/me/orders/${no}`)
      .then(setSiparis)
      .catch((e) => (bulunamadi(e) ? setYok(true) : setYuklemeHatasi(errorMessage(e))));
  }, [no]);

  useEffect(() => {
    if (kullanici) yukle();
  }, [kullanici, yukle]);

  const paket = siparis?.packages.find((p) => p.id === paketId) ?? null;
  const kalemler = useMemo(
    () => (paket ? paket.items.map((i) => ({ ...i, enFazla: garantiAdet(paket, i.productId) })).filter((i) => i.enFazla > 0) : []),
    [paket]
  );

  useEffect(() => {
    if (kalemler.length === 1) setUrun(kalemler[0].productId);
  }, [kalemler]);

  if (hazir && !kullanici) return <Redirect href="/giris" />;
  if (yuklemeHatasi !== null) return <YuklemeHatasi baslik="Sipariş yüklenemedi" mesaj={yuklemeHatasi} onTekrar={yukle} />;
  if (yok || (siparis && !paket)) return <Bos ikon="construct-outline" baslik="Paket bulunamadı" />;
  if (!siparis || !paket) return <Yukleniyor />;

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
      <ScrollView contentContainerStyle={{ padding: bosluk.l, gap: bosluk.l }} keyboardShouldPersistTaps="handled">
        <Text style={st.kucuk}>
          {siparis.orderNumber} · {paket.storeName}
          {paket.warrantyUntil ? ` · Garanti bitişi ${tarih(paket.warrantyUntil, false)}` : ""}
        </Text>

        <Kart style={{ gap: bosluk.s }}>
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
                <Ionicons name={secildi ? "radio-button-on" : "radio-button-off"} size={18} color={secildi ? renk.marka600 : renk.murekkep400} />
                <View style={st.gorsel}>{i.imageUrl ? <Image source={resim(i.imageUrl)} style={{ flex: 1 }} contentFit="contain" /> : null}</View>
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
                  <Ionicons name="remove" size={18} color={adet <= 1 ? renk.murekkep300 : renk.murekkep800} />
                </Pressable>
                <Text style={st.sayacYazi}>{adet}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Bir artır"
                  disabled={adet >= secili.enFazla}
                  onPress={() => setAdet(adet + 1)}
                  style={st.sayacTus}
                >
                  <Ionicons name="add" size={18} color={adet >= secili.enFazla ? renk.murekkep300 : renk.murekkep800} />
                </Pressable>
              </View>
            </View>
          ) : null}
        </Kart>

        <Kart style={{ gap: bosluk.s }}>
          <Alan
            etiket="Arıza"
            ipucu="Ne zaman ve nasıl ortaya çıktığını yazın (en az 10 karakter)."
            value={aciklama}
            onChangeText={setAciklama}
            multiline
            maxLength={2000}
          />
        </Kart>

        <Uyari ton="bilgi">
          Mağaza talebi kabul edince ürünü faturasıyla gönderirsiniz. İnceleme sonucunda ürün onarılır, yenisiyle
          değiştirilir ya da ücreti iade edilir. Kabulden önce kargoya vermeyin.
        </Uyari>
        {hata ? <Uyari ton="kotu">{hata}</Uyari> : null}
        <Buton baslik="Talebi gönder" yukleniyor={gidiyor} disabled={!secili} onPress={gonder} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  baslik: { fontSize: 16, fontWeight: "600", color: renk.murekkep900 },
  kucuk: { fontSize: 12, color: renk.murekkep500 },
  ad: { fontSize: 13, fontWeight: "600", color: renk.murekkep800, flexShrink: 1 },
  gorsel: { width: 40, height: 40, borderRadius: kose.s, backgroundColor: renk.beyaz, borderWidth: 1, borderColor: renk.murekkep100, padding: 3 },
  secenek: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: renk.murekkep100,
    borderRadius: kose.s,
    padding: bosluk.s,
    minHeight: 48
  },
  secenekSecili: { borderColor: renk.marka600, backgroundColor: renk.marka50 },
  adetSatiri: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sayac: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: renk.murekkep200, borderRadius: kose.s },
  sayacTus: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  sayacYazi: { minWidth: 22, textAlign: "center", fontWeight: "700", color: renk.murekkep900 }
});
