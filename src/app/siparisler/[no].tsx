import { useCallback, useState } from "react";
import { Alert, Platform, ScrollView } from "react-native";
import { Redirect, Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { api, bulunamadi } from "@/lib/api";
import { useOturum } from "@/state/Oturum";
import { useMesaj } from "@/components/Mesaj";
import { Bos, Buton, Uyari, Yukleniyor, YuklemeHatasi } from "@/components/Ui";
import { SiparisDetay, type Siparis } from "@/components/SiparisDetay";
import { bosluk } from "@/tema";

export default function SiparisSayfasi() {
  const { no } = useLocalSearchParams<{ no: string }>();
  const router = useRouter();
  const mesaj = useMesaj();
  const { kullanici, hazir } = useOturum();
  const [siparis, setSiparis] = useState<Siparis | null>(null);
  const [durum, setDurum] = useState<"yukleniyor" | "hazir" | "yok" | "hata">("yukleniyor");
  const [hataMetni, setHataMetni] = useState("");
  const [iptalEdiliyor, setIptalEdiliyor] = useState(false);

  const yukle = useCallback(() => {
    setHataMetni("");
    api
      .get<Siparis>(`/me/orders/${no}`)
      .then((s) => {
        setSiparis(s);
        setDurum("hazir");
      })
      .catch((e) => {
        setHataMetni(e?.message ?? "");
        // Zaten yüklü sipariş varken gelen geçici hata ekranı boşaltmasın.
        setDurum((d) => (d === "hazir" ? d : bulunamadi(e) ? "yok" : "hata"));
      });
  }, [no]);

  /*
   * Oturum diskten geri yüklenmeden istek atılırsa 401 alıp "bulunamadı"
   * diyordu (bağlantıyla / bildirimden doğrudan açılınca). Önce oturum.
   */
  // Ekrana her dönüşte yenilenir: iade talebi ekranından geri gelince talep görünsün.
  useFocusEffect(
    useCallback(() => {
      if (kullanici) yukle();
    }, [kullanici, yukle])
  );

  async function iptal() {
    if (!siparis) return;
    setIptalEdiliyor(true);
    try {
      await api.post(`/me/orders/${siparis.id}/cancel`);
      setSiparis(await api.get<Siparis>(`/me/orders/${no}`));
      mesaj("Sipariş iptal edildi, stok iade edildi.", "basari");
    } catch (e: any) {
      mesaj(e.message, "hata");
    } finally {
      setIptalEdiliyor(false);
    }
  }

  function iptalSor() {
    if (Platform.OS === "web") return void iptal();
    Alert.alert("Siparişi iptal et", `${siparis?.orderNumber} numaralı sipariş iptal edilecek. Bu işlem geri alınamaz.`, [
      { text: "Vazgeç", style: "cancel" },
      { text: "İptal et", style: "destructive", onPress: () => void iptal() }
    ]);
  }

  if (hazir && !kullanici) return <Redirect href="/giris" />;
  if (durum === "yukleniyor") return <Yukleniyor />;
  if (durum === "hata")
    return (
      <YuklemeHatasi
        baslik="Sipariş yüklenemedi"
        mesaj={hataMetni}
        onTekrar={() => {
          setDurum("yukleniyor");
          yukle();
        }}
      />
    );
  if (durum === "yok" || !siparis)
    return (
      <Bos ikon="receipt-outline" baslik="Sipariş bulunamadı">
        <Buton baslik="Siparişlerim" onPress={() => router.replace("/siparisler")} />
      </Bos>
    );

  return (
    <ScrollView contentContainerStyle={{ padding: bosluk.l, gap: bosluk.m }}>
      <Stack.Screen options={{ title: siparis.orderNumber }} />
      <SiparisDetay
        siparis={siparis}
        onIade={(paket) => router.push({ pathname: "/iade-talebi", params: { no: siparis.orderNumber, paket: paket.id } })}
        onGaranti={(paket) => router.push({ pathname: "/garanti-talebi", params: { no: siparis.orderNumber, paket: paket.id } })}
      />
      {siparis.status === "pending_payment" ? (
        <>
          <Uyari>
            Ödeme bekleniyor. Bu siparişin ödemesi tamamlanmadı. Ödeme yapılmazsa sipariş bir süre sonra otomatik iptal
            edilir ve ürünler stoğa geri döner.
          </Uyari>
          <Buton baslik="Ödemeye devam et" onPress={() => router.push(`/odeme/${siparis.id}`)} />
          <Buton baslik="Siparişi iptal et" tur="tehlike" yukleniyor={iptalEdiliyor} onPress={iptalSor} />
        </>
      ) : null}
    </ScrollView>
  );
}
