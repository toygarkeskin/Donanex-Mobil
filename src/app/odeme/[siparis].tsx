import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useState } from "react";
import { AppState, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/lib/api";
import { odemeAdresiGuvenli } from "@/lib/adres";
import { sunucu } from "@/lib/sunucu";
import { siparisGetir, type VerilenSiparis } from "@/lib/siparis";
import { useOturum } from "@/state/Oturum";
import { useSepet } from "@/state/Sepet";
import { useMesaj } from "@/components/Mesaj";
import { KopyaliDeger } from "@/components/KopyaliDeger";
import { Buton, Kart, Uyari } from "@/components/Ui";
import { bosluk, renk } from "@/tema";

type Sonuc = { status: string; inceleme?: boolean };

/** Android'de tarayıcı açılır açılmaz söz çözülür: kullanıcının uygulamaya dönmesi beklenir. */
function uygulamayaDonus(): Promise<void> {
  return new Promise((bitir) => {
    let ayrildi = false;
    const abone = AppState.addEventListener("change", (durum) => {
      if (durum !== "active") ayrildi = true;
      else if (ayrildi) {
        abone.remove();
        bitir();
      }
    });
  });
}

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
  const [kayit, setKayit] = useState<VerilenSiparis | null>(() => siparisGetir(siparis));
  const [mod, setMod] = useState<"simulated" | "iyzico" | null>(null);
  const [sonuc, setSonuc] = useState<Sonuc | null>(null);
  const [isleniyor, setIsleniyor] = useState(false);
  /** Ödeme kipi okunamadı (ağ/sunucu hatası): ödeme düğmeleri yerine hata ve yeniden deneme gösterilir. */
  const [yontemHatasi, setYontemHatasi] = useState(false);
  const [yontemYukleniyor, setYontemYukleniyor] = useState(false);

  /*
   * Ödeme kipini sunucudan öğrenir. Öğrenilemezse kip UYDURULMAZ: eskiden
   * "benzetim" varsayılıyordu; gerçek ödemede geçici bir ağ hatası müşteriye
   * "Bu bir ödeme benzetimidir, kart girmeyin" gösterip akışı bozuk gösteriyordu.
   */
  const yontemiOgren = useCallback(async () => {
    setYontemHatasi(false);
    setYontemYukleniyor(true);
    try {
      setMod((await api.get<{ mode: "simulated" | "iyzico" }>("/payments/methods")).mode);
    } catch {
      setMod(null);
      setYontemHatasi(true);
    } finally {
      setYontemYukleniyor(false);
    }
  }, []);

  useEffect(() => {
    void yontemiOgren();
  }, [yontemiOgren]);

  /*
   * Uygulama yenilenmiş / ekran başka yerden (Siparişlerim > Ödemeye geç)
   * açılmış olabilir: bellekteki kayıt yoktur. Hesap sahibi numarayı ve kodu
   * sunucudan (şifreli kayıttan) alır; misafirin kodu yalnızca bellektedir.
   */
  useEffect(() => {
    if (kayit || !kullanici) return;
    api
      .get<{ orderNumber?: string; trackingCode?: string | null }>(`/me/orders/${siparis}`)
      .then((o) => {
        if (o?.orderNumber) setKayit({ orderId: siparis, orderNumber: o.orderNumber, trackingCode: o.trackingCode ?? null });
      })
      .catch(() => {
        /* numara/kod gösterilemez; ödeme akışı hesapla devam eder */
      });
  }, [kayit, kullanici, siparis]);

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
      if (!odemeAdresiGuvenli(r.paymentPageUrl, sunucu())) throw new Error("Ödeme sayfasının adresi güvenli değil.");
      const donus = Platform.OS === "android" ? uygulamayaDonus() : null;
      await WebBrowser.openBrowserAsync(r.paymentPageUrl);
      await donus;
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
      } else {
        mesaj("Ödeme sonucu öğrenilemedi. Tekrar ödemeden önce siparişinizin durumunu kontrol edin.", "hata");
      }
    } catch (e) {
      mesaj(errorMessage(e), "hata");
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
    } catch (e) {
      mesaj(errorMessage(e), "hata");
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

      {kayit ? (
        <Kart style={{ gap: bosluk.m }}>
          <KopyaliDeger
            etiket="Sipariş numaranız"
            deger={kayit.orderNumber}
            dugme="Numarayı kopyala"
            hata="Numarayı basılı tutup kopyalayabilirsiniz."
          />
          {kayit.trackingCode ? (
            <KopyaliDeger
              etiket="Sipariş takip kodunuz"
              deger={kayit.trackingCode}
            />
          ) : null}
          <Text style={st.aciklamaSol}>
            Bu kodu saklayın. Siparişinizi sipariş takip ekranında sipariş
            numaranız ve bu kodla sorgulayabilirsiniz
            {kullanici ? "; kodu siparişlerim ekranında da görürsünüz." : "."}
          </Text>
        </Kart>
      ) : null}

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
          {yontemHatasi ? (
            <Kart style={{ gap: bosluk.s }}>
              <Uyari ton="kotu">
                Ödeme yöntemi yüklenemedi. Bağlantı kurulamadı; siparişiniz kayıtlı, ödeme seçenekleri açılınca devam
                edebilirsiniz.
              </Uyari>
              <Buton baslik="Yeniden dene" tur="ikincil" yukleniyor={yontemYukleniyor} onPress={yontemiOgren} />
            </Kart>
          ) : null}

          {mod === "simulated" ? (
            <Uyari>
              Bu bir ödeme benzetimidir. Gerçek bir ödeme sağlayıcısı bağlı
              değil ve para hareketi olmaz. Kart bilgisi girmeyin; sonucu
              aşağıdan siz seçersiniz.
            </Uyari>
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
  sonuc: { fontSize: 20, fontWeight: "600", color: renk.murekkep900 },
  aciklama: {
    fontSize: 14,
    color: renk.murekkep500,
    textAlign: "center",
    lineHeight: 20,
  },
  aciklamaSol: { fontSize: 12, color: renk.murekkep500, lineHeight: 18 },
});
