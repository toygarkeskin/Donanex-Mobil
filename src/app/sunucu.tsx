import { errorMessage } from "@/lib/errors";
import { useState } from "react";
import { ScrollView, Text } from "react-native";
import { useRouter } from "expo-router";
import { sunucu, sunucuDegistir, varsayilanSunucu } from "@/lib/sunucu";
import { adresCozumle } from "@/lib/adres";
import { onayla } from "@/lib/onay";
import { useMesaj } from "@/components/Mesaj";
import { useOturum } from "@/state/Oturum";
import { useSepet } from "@/state/Sepet";
import { sepetKimligiSil } from "@/lib/api";
import { Alan, Buton, Kart, Uyari } from "@/components/Ui";
import { bosluk, renk } from "@/tema";

/**
 * Hangi Donanex sunucusuna bağlanılacağı. Telefonda en kolayı tünel adresi
 * (node scripts/tunel.js'in yazdığı https://….trycloudflare.com); aynı Wi-Fi
 * ağındaysa bilgisayarın adresi de olur (http://192.168.x.x:8090).
 */
export default function SunucuAyari() {
  const router = useRouter();
  const mesaj = useMesaj();
  const { cikis } = useOturum();
  const sepet = useSepet();
  const [adres, setAdres] = useState(sunucu());
  const [deneniyor, setDeneniyor] = useState(false);
  const [hata, setHata] = useState("");

  /** Sunucu gerçekten Donanex mi? Yanıt vermeyen adres kaydedilmez. */
  async function donanexMi(hedef: string): Promise<boolean> {
    const iptal = new AbortController();
    const zamanlayici = setTimeout(() => iptal.abort(), 8000);
    try {
      const yanit = await fetch(`${hedef}/api/health`, { signal: iptal.signal });
      return yanit.ok && (await yanit.json())?.service === "donanex-api";
    } catch {
      return false;
    } finally {
      clearTimeout(zamanlayici);
    }
  }

  async function uygula(yeni: string | null) {
    setDeneniyor(true);
    try {
      // Jetonlar ve misafir sepeti eski sunucuya ait: oturum kapalı görünse de temizlenir.
      await cikis();
      await sepetKimligiSil();
      await sunucuDegistir(yeni);
      await sepet.yukle();
      mesaj("Sunucu adresi kaydedildi.", "basari");
      router.replace("/");
    } catch (e) {
      setHata(errorMessage(e));
    } finally {
      setDeneniyor(false);
    }
  }

  async function kaydet(yeni: string | null) {
    setHata("");
    setDeneniyor(true);
    try {
      const hedef = yeni ? adresCozumle(yeni) : varsayilanSunucu();
      if (hedef === sunucu()) throw new Error("Zaten bu sunucuya bağlısınız.");
      if (!(await donanexMi(hedef))) throw new Error(`${hedef} adresinde Donanex sunucusu yanıt vermedi.`);
      onayla(
        "Sunucu değiştirilsin mi?",
        `Oturumunuz kapatılacak. Bundan sonra parolanız ve bilgileriniz ${hedef} adresine gönderilecek. Yalnızca güvendiğiniz bir sunucuyu kabul edin.`,
        "Değiştir",
        () => void uygula(yeni)
      );
    } catch (e) {
      setHata(errorMessage(e));
    } finally {
      setDeneniyor(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: bosluk.l, gap: bosluk.l }} keyboardShouldPersistTaps="handled">
      <Kart style={{ gap: bosluk.m }}>
        <Text style={{ fontSize: 14, color: renk.murekkep600, lineHeight: 20 }}>
          {"Bilgisayarda tünel açıkken (node scripts/tunel.js) verdiği"} https adresini buraya yazın. Aynı Wi-Fi ağındaysanız bilgisayarın yerel adresi de
          çalışır.
        </Text>
        {hata ? <Uyari ton="kotu">{hata}</Uyari> : null}
        <Alan
          etiket="Sunucu adresi"
          value={adres}
          onChangeText={setAdres}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder="https://….trycloudflare.com"
        />
        <Buton baslik="Dene ve kaydet" yukleniyor={deneniyor} onPress={() => kaydet(adres)} />
        <Buton baslik={`Varsayılana dön (${varsayilanSunucu()})`} tur="hayalet" disabled={deneniyor} onPress={() => kaydet(null)} />
      </Kart>
    </ScrollView>
  );
}
