import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/lib/api";
import { siparisGetir } from "@/lib/siparis";
import { useOturum } from "@/state/Oturum";
import { useSepet } from "@/state/Sepet";
import { useMesaj } from "@/components/Mesaj";
import { Buton, Kart, Uyari } from "@/components/Ui";
import { bosluk, kose, renk } from "@/tema";

type Sonuc = { status: string; inceleme?: boolean };

/**
 * Ödeme. Sunucu hangi yolun açık olduğunu söyler:
 *  - iyzico: kart bilgisi iyzico'nun güvenli sayfasında (uygulama içi
 *    tarayıcı) girilir, uygulama kart bilgisi görmez. Tarayıcı kapanınca
 *    sonuç SUNUCUDAN sorulur (sunucu iyzico'ya sormuş olur).
 *  - simulated: benzetim; para hareketi yok, kart bilgisi istenmez.
 */
export default function OdemeEkrani() {
  const { siparis } = useLocalSearchParams<{ siparis: string }>();
  const router = useRouter();
  const { kullanici } = useOturum();
  const sepet = useSepet();
  const mesaj = useMesaj();
  const kayit = siparisGetir(siparis);
  const [mod, setMod] = useState<"simulated" | "iyzico" | null>(null);
  const [sonuc, setSonuc] = useState<Sonuc | null>(null);
  const [isleniyor, setIsleniyor] = useState(false);

  useEffect(() => {
    api
      .get<{ mode: "simulated" | "iyzico" }>("/payments/methods")
      .then((r) => setMod(r.mode))
      .catch(() => setMod("simulated"));
  }, []);

  /** Siparişin güncel durumu: hesapla ya da takip koduyla. */
  async function durumSor(): Promise<string | null> {
    try {
      if (kullanici)
        return (await api.get<{ status: string }>(`/me/orders/${siparis}`))
          .status;
      if (kayit?.trackingCode) {
        return (
          await api.post<{ status: string }>("/orders/track", {
            orderNumber: kayit.orderNumber,
            trackingCode: kayit.trackingCode,
          })
        ).status;
      }
    } catch {
      /* aşağıda bilinmiyor sayılır */
    }
    return null;
  }

  async function kartlaOde() {
    setIsleniyor(true);
    try {
      const r = await api.post<{ paymentPageUrl: string }>(
        `/orders/${siparis}/checkout-form`,
        {
          trackingCode: kayit?.trackingCode ?? null,
        },
      );
      await WebBrowser.openBrowserAsync(r.paymentPageUrl);
      // Tarayıcı kapandı: sonuç sunucuya sorulur (iyzico geri dönüşü işlemiş olur).
      const durum = await durumSor();
      if (durum === "paid" || durum === "completed") {
        setSonuc({ status: "paid" });
        await sepet.yukle();
      } else if (durum === "pending_payment") {
        mesaj(
          "Ödeme tamamlanmadı. Yeniden deneyebilirsiniz; ödeme incelemedeyse sonuç bildirimle gelir.",
          "bilgi",
        );
      } else if (durum) {
        setSonuc({ status: durum });
      }
    } catch (e: any) {
      mesaj(e.message, "hata");
    } finally {
      setIsleniyor(false);
    }
  }

  async function ode(outcome: "success" | "failure") {
    setIsleniyor(true);
    try {
      const r = await api.post<{ status: string }>(
        `/orders/${siparis}/payment`,
        { outcome, trackingCode: kayit?.trackingCode ?? null },
      );
      setSonuc(r);
      await sepet.yukle();
      mesaj(
        outcome === "success"
          ? "Ödeme alındı."
          : "Ödeme başarısız sayıldı, stok iade edildi.",
        outcome === "success" ? "basari" : "bilgi",
      );
    } catch (e: any) {
      mesaj(e.message, "hata");
    } finally {
      setIsleniyor(false);
    }
  }

  const basarili = sonuc?.status === "paid" || sonuc?.status === "completed";

  return (
    <ScrollView contentContainerStyle={{ padding: bosluk.l, gap: bosluk.l }}>
      <Stack.Screen
        options={{ title: kayit ? `Sipariş ${kayit.orderNumber}` : "Ödeme" }}
      />

      {sonuc ? (
        <Kart
          style={{
            alignItems: "center",
            gap: bosluk.s,
            paddingVertical: bosluk.xl,
          }}
        >
          <Ionicons
            name={basarili ? "checkmark-circle" : "close-circle"}
            size={56}
            color={basarili ? renk.yesil : renk.kirmizi}
          />
          <Text style={st.sonuc}>
            {basarili ? "Siparişiniz alındı" : "Ödeme başarısız"}
          </Text>
          <Text style={st.aciklama}>
            {basarili
              ? "Satıcılar siparişinizi hazırlamaya başlayacak. Kargo bilgisi bildirim olarak gelecek."
              : "Stok iade edildi. Sepetinize dönüp yeniden deneyebilirsiniz."}
          </Text>
          <View style={{ alignSelf: "stretch", gap: 8, marginTop: bosluk.s }}>
            {kullanici ? (
              <Buton
                baslik="Siparişlerim"
                onPress={() => router.replace("/siparisler")}
              />
            ) : null}
            <Buton
              baslik="Alışverişe devam"
              tur="ikincil"
              onPress={() => router.replace("/")}
            />
          </View>
        </Kart>
      ) : (
        <>
          {mod === "simulated" ? (
            <Uyari>
              Bu bir ödeme benzetimidir. Gerçek bir ödeme sağlayıcısı bağlı
              değil ve para hareketi olmaz. Kart bilgisi girmeyin; sonucu
              aşağıdan siz seçersiniz.
            </Uyari>
          ) : null}

          {kayit?.trackingCode ? (
            <Kart style={{ gap: bosluk.s }}>
              <Text style={st.baslik}>Sipariş takip kodunuz</Text>
              <Text selectable style={st.kod}>
                {kayit.trackingCode}
              </Text>
              <Text style={st.aciklamaSol}>
                Bu kodu saklayın (basılı tutup kopyalayabilirsiniz). Üye
                değilseniz siparişinizi görmek için sipariş numarasıyla birlikte
                gerekir.
              </Text>
            </Kart>
          ) : null}

          {!kayit && !kullanici ? (
            <Uyari ton="kotu">
              Bu siparişin takip kodu bu cihazda bulunamadı. Ödeme yapmak için
              giriş yapın.
            </Uyari>
          ) : null}

          {mod === "iyzico" ? (
            <>
              <Buton
                baslik="Kartla öde"
                ikon="card-outline"
                yukleniyor={isleniyor}
                onPress={kartlaOde}
              />
              <Text style={st.aciklama}>
                Kart bilgilerinizi iyzico&apos;nun güvenli ödeme sayfasında
                girersiniz; Donanex kart bilgisi görmez ve saklamaz.
              </Text>
            </>
          ) : null}

          {mod === "simulated" ? (
            <>
              <Buton
                baslik="Ödemeyi onayla (benzetim)"
                ikon="card-outline"
                yukleniyor={isleniyor}
                onPress={() => ode("success")}
              />
              <Buton
                baslik="Başarısız ödeme dene"
                tur="ikincil"
                disabled={isleniyor}
                onPress={() => ode("failure")}
              />
            </>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  baslik: {
    fontSize: 13,
    fontWeight: "700",
    color: renk.murekkep500,
    letterSpacing: 0.5,
  },
  kod: {
    fontFamily: "monospace",
    fontSize: 13,
    backgroundColor: renk.murekkep100,
    borderRadius: kose.s,
    padding: bosluk.m,
    color: renk.murekkep900,
  },
  sonuc: { fontSize: 20, fontWeight: "800", color: renk.murekkep900 },
  aciklama: {
    fontSize: 14,
    color: renk.murekkep500,
    textAlign: "center",
    lineHeight: 20,
  },
  aciklamaSol: { fontSize: 12, color: renk.murekkep500, lineHeight: 18 },
});
