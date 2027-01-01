import { confirmAction } from "@/lib/confirm";
import { errorMessage } from "@/lib/errors";
import { useCallback, useState } from "react";
import { ScrollView } from "react-native";
import { Redirect, Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { api, isNotFound } from "@/lib/api";
import { useSession } from "@/features/auth/session";
import { useToast } from "@/components/toast";
import { EmptyState, Button, Notice, Loading, LoadError } from "@/components/ui";
import { OrderDetail, type Order } from "@/features/orders/order-detail";
import { spacing } from "@/theme";

/** Müşteri kargoya verilmemiş paketi iptal edebilir (sunucudaki kuralla aynı). */
const IPTAL_EDILEBILIR = ["pending", "preparing"];

export default function SiparisSayfasi() {
  const { no } = useLocalSearchParams<{ no: string }>();
  const router = useRouter();
  const mesaj = useToast();
  const { kullanici, hazir } = useSession();
  const [siparis, setSiparis] = useState<Order | null>(null);
  const [durum, setDurum] = useState<"yukleniyor" | "hazir" | "yok" | "hata">("yukleniyor");
  const [hataMetni, setHataMetni] = useState("");
  const [iptalEdiliyor, setIptalEdiliyor] = useState(false);

  const yukle = useCallback(() => {
    setHataMetni("");
    api
      .get<Order>(`/me/orders/${encodeURIComponent(no)}`)
      .then((s) => {
        setSiparis(s);
        setDurum("hazir");
      })
      .catch((e) => {
        setHataMetni(errorMessage(e));
        // Zaten yüklü sipariş varken gelen geçici hata ekranı boşaltmasın.
        setDurum((d) => (d === "hazir" ? d : isNotFound(e) ? "yok" : "hata"));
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
    } catch (e) {
      mesaj(errorMessage(e), "hata");
      setIptalEdiliyor(false);
      return;
    }
    // İptal bitti: buradan sonraki hata iptalin değil, yalnızca yeniden okumanın hatasıdır.
    try {
      const yeni = await api.get<Order>(`/me/orders/${encodeURIComponent(no)}`);
      setSiparis(yeni);
      mesaj(
        yeni.status === "cancelled"
          ? "Sipariş iptal edildi, stok iade edildi."
          : "Kargoya verilmemiş paketler iptal edildi, stok iade edildi.",
        "basari"
      );
    } catch (e) {
      mesaj("Kargoya verilmemiş paketler iptal edildi, stok iade edildi.", "basari");
      setHataMetni(errorMessage(e));
      setDurum("hata");
    } finally {
      setIptalEdiliyor(false);
    }
  }

  function iptalSor() {
    // Kargodaki ya da teslim edilmiş paket iptal edilmez; onayda bu açıkça yazar.
    const tamami = siparis?.packages.every((p) => p.status === "cancelled" || IPTAL_EDILEBILIR.includes(p.status));
    confirmAction(
      "Siparişi iptal et",
      tamami
        ? `${siparis?.orderNumber} numaralı sipariş iptal edilecek. Bu işlem geri alınamaz.`
        : `${siparis?.orderNumber} numaralı siparişin yalnızca kargoya verilmemiş paketleri iptal edilecek. Bu işlem geri alınamaz.`,
      "İptal et",
      () => void iptal()
    );
  }

  if (hazir && !kullanici) return <Redirect href="/giris" />;
  if (durum === "yukleniyor") return <Loading />;
  if (durum === "hata")
    return (
      <LoadError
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
      <EmptyState ikon="receipt-outline" baslik="Sipariş bulunamadı">
        <Button baslik="Siparişlerim" onPress={() => router.replace("/siparisler")} />
      </EmptyState>
    );

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.l, gap: spacing.m }}>
      <Stack.Screen options={{ title: siparis.orderNumber }} />
      <OrderDetail
        siparis={siparis}
        onIade={(paket) => router.push({ pathname: "/iade-talebi", params: { no: siparis.orderNumber, paket: paket.id } })}
        onGaranti={(paket) => router.push({ pathname: "/garanti-talebi", params: { no: siparis.orderNumber, paket: paket.id } })}
      />
      {siparis.status === "pending_payment" ? (
        <>
          <Notice>
            Ödeme bekleniyor. Bu siparişin ödemesi tamamlanmadı. Ödeme yapılmazsa sipariş bir süre sonra otomatik iptal
            edilir ve ürünler stoğa geri döner.
          </Notice>
          <Button baslik="Ödemeye devam et" onPress={() => router.push(`/odeme/${siparis.id}`)} />
        </>
      ) : null}
      {siparis.packages.some((p) => IPTAL_EDILEBILIR.includes(p.status)) ? (
        <Button baslik="Siparişi iptal et" tur="tehlike" yukleniyor={iptalEdiliyor} onPress={iptalSor} />
      ) : null}
    </ScrollView>
  );
}
