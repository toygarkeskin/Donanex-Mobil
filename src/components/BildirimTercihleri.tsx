import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";
import { api } from "@/lib/api";
import { useMesaj } from "./Mesaj";
import { Buton, Kart, Uyari } from "./Ui";
import { bosluk, kose, renk } from "@/tema";

/*
 * Bildirim tercihleri (web'deki aynı adlı bileşenin karşılığı). Yalnızca
 * kapatılabilen konular listelenir; güvenlik, ödeme, iptal ve iade
 * bildirimleri sunucuda da kapatılamaz.
 */
const KONULAR: Record<string, { ad: string; aciklama: string }> = {
  shipping: { ad: "Kargo adımları", aciklama: "Paket hazırlanıyor, kargoya verildi, teslim edildi" },
  support: { ad: "Destek yanıtları", aciklama: "Destek talebinize cevap yazıldığında" },
  feedback: { ad: "Soru ve yorum yanıtları", aciklama: "Mağaza sorunuzu ya da yorumunuzu yanıtladığında" }
};

interface Konu {
  topic: string;
  email: boolean;
  inApp: boolean;
}

export function BildirimTercihleri() {
  const mesaj = useMesaj();
  const [konular, setKonular] = useState<Konu[] | null>(null);
  const [hata, setHata] = useState("");
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [degisti, setDegisti] = useState(false);

  const yukle = useCallback(async () => {
    setHata("");
    try {
      setKonular((await api.get<{ topics: Konu[] }>("/me/notification-preferences")).topics);
      setDegisti(false);
    } catch (e) {
      setHata(errorMessage(e, "Yüklenemedi."));
    }
  }, []);

  useEffect(() => {
    void yukle();
  }, [yukle]);

  const ayarla = (konu: string, alan: "email" | "inApp", deger: boolean) => {
    setKonular((k) => k && k.map((x) => (x.topic === konu ? { ...x, [alan]: deger } : x)));
    setDegisti(true);
  };

  async function kaydet() {
    if (!konular) return;
    setKaydediliyor(true);
    try {
      const r = await api.put<{ message?: string }>("/me/notification-preferences", { topics: konular });
      mesaj(r.message || "Bildirim tercihleriniz kaydedildi.", "basari");
      setDegisti(false);
    } catch (e) {
      mesaj(errorMessage(e), "hata");
    } finally {
      setKaydediliyor(false);
    }
  }

  return (
    <Kart style={{ gap: bosluk.m }}>
      <Text style={st.baslik}>Bildirim tercihleri</Text>
      <Text style={st.metin}>
        Hangi gelişmelerde e-posta ve uygulama içi bildirim alacağınızı seçin. Güvenlik, giriş kodu, sipariş ve ödeme,
        iptal, iade ve garanti bildirimleri her zaman gönderilir.
      </Text>

      {hata ? (
        <>
          <Uyari ton="kotu">{hata}</Uyari>
          <Buton baslik="Tekrar dene" tur="ikincil" kucuk onPress={yukle} />
        </>
      ) : !konular ? (
        <Text style={st.kucuk}>Yükleniyor…</Text>
      ) : (
        <>
          <View style={st.liste}>
            {konular.map((k, i) => {
              const b = KONULAR[k.topic];
              return (
                <View key={k.topic} style={[st.satir, i > 0 && st.ayrac]}>
                  <Text style={st.ad}>{b?.ad ?? k.topic}</Text>
                  {b ? <Text style={st.kucuk}>{b.aciklama}</Text> : null}
                  <View style={st.anahtar}>
                    <Text style={st.metin}>E-posta</Text>
                    <Switch
                      value={k.email}
                      onValueChange={(v) => ayarla(k.topic, "email", v)}
                      trackColor={{ true: renk.marka600 }}
                      accessibilityLabel={`${b?.ad ?? k.topic}: e-posta`}
                    />
                  </View>
                  <View style={st.anahtar}>
                    <Text style={st.metin}>Uygulama içi</Text>
                    <Switch
                      value={k.inApp}
                      onValueChange={(v) => ayarla(k.topic, "inApp", v)}
                      trackColor={{ true: renk.marka600 }}
                      accessibilityLabel={`${b?.ad ?? k.topic}: uygulama içi`}
                    />
                  </View>
                </View>
              );
            })}
          </View>
          <Buton baslik="Tercihlerimi kaydet" yukleniyor={kaydediliyor} disabled={!degisti} onPress={kaydet} />
        </>
      )}
    </Kart>
  );
}

const st = StyleSheet.create({
  baslik: { fontSize: 16, fontWeight: "600", color: renk.murekkep900 },
  metin: { fontSize: 14, color: renk.murekkep700, lineHeight: 20 },
  kucuk: { fontSize: 12, color: renk.murekkep500 },
  liste: { borderWidth: 1, borderColor: renk.murekkep100, borderRadius: kose.m },
  satir: { padding: bosluk.m, gap: 4 },
  ayrac: { borderTopWidth: 1, borderTopColor: renk.murekkep100 },
  ad: { fontSize: 15, fontWeight: "600", color: renk.murekkep900 },
  anahtar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }
});
