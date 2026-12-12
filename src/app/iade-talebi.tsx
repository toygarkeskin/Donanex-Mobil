import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { api, bulunamadi } from "@/lib/api";
import { IADE_SEBEBI, iadeEdilebilirAdet, para, tarih } from "@/lib/bicim";
import { resim } from "@/lib/sunucu";
import { useOturum } from "@/state/Oturum";
import { useMesaj } from "@/components/Mesaj";
import { Alan, Bos, Buton, Kart, Uyari, Yukleniyor, YuklemeHatasi } from "@/components/Ui";
import type { Siparis } from "@/components/SiparisDetay";
import { bosluk, kose, renk } from "@/tema";

/**
 * İade talebi (web'deki sipariş sayfasındaki pencereyle aynı kurallar):
 * ürün ve adet, sebep, açıklama. Adetler önceki (reddedilmemiş) taleplerdekiler
 * düşülerek sınırlanıyor; sunucu da aynı kuralı uyguluyor.
 */
export default function IadeTalebiEkrani() {
  const { no, paket: paketId } = useLocalSearchParams<{ no: string; paket: string }>();
  const { kullanici, hazir } = useOturum();
  const router = useRouter();
  const mesaj = useMesaj();
  const [siparis, setSiparis] = useState<Siparis | null>(null);
  const [yok, setYok] = useState(false);
  const [yuklemeHatasi, setYuklemeHatasi] = useState<string | null>(null);
  const [adetler, setAdetler] = useState<Record<string, number>>({});
  const [sebep, setSebep] = useState("");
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
    () => (paket ? paket.items.map((i) => ({ ...i, enFazla: iadeEdilebilirAdet(paket, i.productId) })).filter((i) => i.enFazla > 0) : []),
    [paket]
  );

  // Tek ürün varsa seçili gelsin.
  useEffect(() => {
    if (kalemler.length === 1) setAdetler({ [kalemler[0].productId]: 1 });
  }, [kalemler]);

  if (hazir && !kullanici) return <Redirect href="/giris" />;
  if (yuklemeHatasi !== null) return <YuklemeHatasi baslik="Sipariş yüklenemedi" mesaj={yuklemeHatasi} onTekrar={yukle} />;
  if (yok || (siparis && !paket)) return <Bos ikon="return-down-back-outline" baslik="Paket bulunamadı" />;
  if (!siparis || !paket) return <Yukleniyor />;

  const secilen = kalemler.filter((i) => (adetler[i.productId] ?? 0) > 0);
  const tutar = secilen.reduce((t, i) => t + Number(i.unitPrice?.cents ?? 0) * (adetler[i.productId] ?? 0), 0);
  const degistir = (id: string, fark: number, enFazla: number) =>
    setAdetler((a) => ({ ...a, [id]: Math.min(enFazla, Math.max(0, (a[id] ?? 0) + fark)) }));

  async function gonder() {
    setHata("");
    if (!secilen.length) return setHata("İade edilecek en az bir ürün seçin.");
    if (!sebep) return setHata("İade sebebini seçin.");
    if (sebep === "other" && !aciklama.trim()) return setHata("\"Diğer\" seçtiyseniz kısa bir açıklama yazın.");
    setGidiyor(true);
    try {
      const r = await api.post<{ message: string }>("/me/returns", {
        packageId: paketId,
        reason: sebep,
        note: aciklama.trim() || null,
        items: secilen.map((i) => ({ productId: i.productId, quantity: adetler[i.productId] }))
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
          {paket.returnableUntil ? ` · Son iade tarihi ${tarih(paket.returnableUntil, false)}` : ""}
        </Text>

        <Kart style={{ gap: bosluk.s }}>
          <Text style={st.baslik}>Ürünler</Text>
          {kalemler.map((i) => {
            const adet = adetler[i.productId] ?? 0;
            return (
              <View key={i.productId} style={st.kalem}>
                <View style={st.gorsel}>{i.imageUrl ? <Image source={resim(i.imageUrl)} style={{ flex: 1 }} contentFit="contain" /> : null}</View>
                <View style={{ flex: 1 }}>
                  <Text style={st.ad} numberOfLines={2}>
                    {i.name}
                  </Text>
                  <Text style={st.kucuk}>
                    {para(i.unitPrice)} · en fazla {i.enFazla}
                  </Text>
                </View>
                <View style={st.sayac}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${i.name} bir azalt`}
                    disabled={adet === 0}
                    onPress={() => degistir(i.productId, -1, i.enFazla)}
                    style={st.sayacTus}
                  >
                    <Ionicons name="remove" size={18} color={adet === 0 ? renk.murekkep300 : renk.murekkep800} />
                  </Pressable>
                  <Text style={st.sayacYazi} accessibilityLabel={`${adet} adet`}>
                    {adet}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${i.name} bir artır`}
                    disabled={adet >= i.enFazla}
                    onPress={() => degistir(i.productId, 1, i.enFazla)}
                    style={st.sayacTus}
                  >
                    <Ionicons name="add" size={18} color={adet >= i.enFazla ? renk.murekkep300 : renk.murekkep800} />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </Kart>

        <Kart style={{ gap: bosluk.s }}>
          <Text style={st.baslik}>Sebep</Text>
          {Object.entries(IADE_SEBEBI).map(([anahtar, ad]) => (
            <Pressable
              key={anahtar}
              accessibilityRole="radio"
              accessibilityState={{ checked: sebep === anahtar }}
              onPress={() => setSebep(anahtar)}
              style={[st.secenek, sebep === anahtar && st.secenekSecili]}
            >
              <Ionicons
                name={sebep === anahtar ? "radio-button-on" : "radio-button-off"}
                size={18}
                color={sebep === anahtar ? renk.marka600 : renk.murekkep400}
              />
              <Text style={st.secenekYazi}>{ad}</Text>
            </Pressable>
          ))}
          <Alan
            etiket={sebep === "other" ? "Açıklama (zorunlu)" : "Açıklama"}
            ipucu="Arızayı ya da sorunu kısaca anlatın."
            value={aciklama}
            onChangeText={setAciklama}
            multiline
            maxLength={1000}
          />
        </Kart>

        <Uyari ton="bilgi">
          Mağaza onaylayınca ürünü faturasıyla, orijinal kutusunda gönderirsiniz. Ürün ulaşıp kontrol edilince para iadesi
          ödeme yaptığınız yönteme yapılır. Onaydan önce kargoya vermeyin.
        </Uyari>
        {hata ? <Uyari ton="kotu">{hata}</Uyari> : null}

        <Text style={st.tutar}>İade tutarı: {para({ cents: tutar })}</Text>
        <Buton baslik="Talebi gönder" yukleniyor={gidiyor} disabled={!secilen.length} onPress={gonder} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  baslik: { fontSize: 16, fontWeight: "600", color: renk.murekkep900 },
  kucuk: { fontSize: 12, color: renk.murekkep500 },
  kalem: { flexDirection: "row", alignItems: "center", gap: bosluk.s },
  gorsel: { width: 48, height: 48, borderRadius: kose.s, backgroundColor: renk.beyaz, borderWidth: 1, borderColor: renk.murekkep100, padding: 3 },
  ad: { fontSize: 13, fontWeight: "600", color: renk.murekkep800 },
  sayac: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: renk.murekkep200, borderRadius: kose.s },
  sayacTus: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  sayacYazi: { minWidth: 22, textAlign: "center", fontWeight: "700", color: renk.murekkep900 },
  secenek: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: renk.murekkep100,
    borderRadius: kose.s,
    paddingHorizontal: bosluk.s,
    minHeight: 44
  },
  secenekSecili: { borderColor: renk.marka600, backgroundColor: renk.marka50 },
  secenekYazi: { fontSize: 14, color: renk.murekkep800, flexShrink: 1 },
  tutar: { fontSize: 15, fontWeight: "700", color: renk.murekkep900 }
});
