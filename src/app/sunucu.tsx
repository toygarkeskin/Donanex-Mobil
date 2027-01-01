import { errorMessage } from "@/lib/errors";
import { useState } from "react";
import { ScrollView, Text } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { canChangeServer, getServerUrl, setServerUrl, getDefaultServerUrl } from "@/lib/server";
import { resolveServerUrl } from "@/lib/server-url";
import { confirmAction } from "@/lib/confirm";
import { useToast } from "@/components/toast";
import { useSession } from "@/features/auth/session";
import { useCart } from "@/features/cart/cart";
import { useNewYear } from "@/features/new-year/new-year";
import { clearGuestCartId } from "@/lib/api";
import { Field, Button, Card, Notice } from "@/components/ui";
import { spacing, colors } from "@/theme";

/**
 * Hangi Donanex sunucusuna bağlanılacağı. Telefonda en kolayı tünel adresi
 * (node scripts/tunel.js'in yazdığı https://….trycloudflare.com); aynı Wi-Fi
 * ağındaysa bilgisayarın adresi de olur (http://192.168.x.x:8090).
 */
export default function SunucuAyari() {
  const router = useRouter();
  const mesaj = useToast();
  const { cikis } = useSession();
  const sepet = useCart();
  const { yenile: yilbasiYenile } = useNewYear();
  const [adres, setAdres] = useState(getServerUrl());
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
      await clearGuestCartId();
      await setServerUrl(yeni);
      void yilbasiYenile();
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
      const hedef = yeni ? resolveServerUrl(yeni) : getDefaultServerUrl();
      if (hedef === getServerUrl()) throw new Error("Zaten bu sunucuya bağlısınız.");
      if (!(await donanexMi(hedef))) throw new Error(`${hedef} adresinde Donanex sunucusu yanıt vermedi.`);
      confirmAction(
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

  // Bağlantıyla (donanexmobil://sunucu) da açılamaz.
  if (!canChangeServer()) return <Redirect href="/hesap" />;

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.l, gap: spacing.l }} keyboardShouldPersistTaps="handled">
      <Card style={{ gap: spacing.m }}>
        <Text style={{ fontSize: 14, color: colors.murekkep600, lineHeight: 20 }}>
          {"Bilgisayarda tünel açıkken (node scripts/tunel.js) verdiği"} https adresini buraya yazın. Aynı Wi-Fi ağındaysanız bilgisayarın yerel adresi de
          çalışır.
        </Text>
        {hata ? <Notice ton="kotu">{hata}</Notice> : null}
        <Field
          etiket="Sunucu adresi"
          value={adres}
          onChangeText={setAdres}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder="https://….trycloudflare.com"
        />
        <Button baslik="Dene ve kaydet" yukleniyor={deneniyor} onPress={() => kaydet(adres)} />
        <Button baslik={`Varsayılana dön (${getDefaultServerUrl()})`} tur="hayalet" disabled={deneniyor} onPress={() => kaydet(null)} />
      </Card>
    </ScrollView>
  );
}
