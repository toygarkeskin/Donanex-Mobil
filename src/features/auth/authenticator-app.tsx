import { errorMessage } from "@/lib/errors";
import { useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { api } from "@/lib/api";
import { useToast } from "@/components/toast";
import { Field, Button, Notice } from "@/components/ui";
import { RecoveryCodeList } from "@/features/auth/recovery-codes";
import { spacing, colors } from "@/theme";

/**
 * Doğrulama uygulaması (TOTP). Uygulama çoğu zaman bu telefondadır, bu yüzden
 * QR yerine "uygulamada aç" bağlantısı ve kopyalanabilir anahtar var. Kod
 * onaylanana kadar giriş değişmez; anahtar yalnızca bellekte durur.
 */
export function AuthenticatorApp({ acik, eposta, onDegisti }: { acik: boolean; eposta?: string; onDegisti: () => void }) {
  const mesaj = useToast();
  const [adim, setAdim] = useState<"bos" | "parola" | "onay" | "kapat">("bos");
  const [parola, setParola] = useState("");
  const [kod, setKod] = useState("");
  const [kurulum, setKurulum] = useState<{ secret: string; uri: string } | null>(null);
  const [kodlar, setKodlar] = useState<string[]>([]);
  const [hata, setHata] = useState("");
  const [calisiyor, setCalisiyor] = useState(false);

  function sifirla() {
    setAdim("bos");
    setParola("");
    setKod("");
    setKurulum(null);
    setHata("");
  }

  async function calistir(is: () => Promise<void>) {
    setHata("");
    setCalisiyor(true);
    try {
      await is();
    } catch (e) {
      setHata(errorMessage(e));
    } finally {
      setCalisiyor(false);
    }
  }

  const basla = () =>
    calistir(async () => {
      setKurulum(await api.post<{ secret: string; uri: string }>("/me/totp/setup", { currentPassword: parola }));
      setParola("");
      setAdim("onay");
    });

  const onayla = () =>
    calistir(async () => {
      const r = await api.post<{ message: string; recoveryCodes: string[] }>("/me/totp/confirm", { code: kod });
      sifirla();
      setKodlar(r.recoveryCodes ?? []);
      mesaj(r.message, "basari");
      onDegisti();
    });

  // Aynı alana uygulamadaki 6 hane ya da kurtarma kodu yazılabilir.
  const kapat = () =>
    calistir(async () => {
      const temiz = kod.replace(/[\s-]+/g, "");
      const r = await api.post<{ message: string }>("/me/totp/disable", {
        currentPassword: parola,
        ...(/^\d{6}$/.test(temiz) ? { code: temiz } : { recoveryCode: kod }),
      });
      sifirla();
      mesaj(r.message, "basari");
      onDegisti();
    });

  async function anahtariKopyala() {
    try {
      await Clipboard.setStringAsync(kurulum!.secret, { android: { isSensitive: true } });
      mesaj("Anahtar panoya kopyalandı.", "basari");
    } catch {
      mesaj("Kopyalanamadı; anahtarı elle yazın.", "bilgi");
    }
  }

  const parolaAlani = (
    <Field
      etiket="Parolanız"
      value={parola}
      onChangeText={setParola}
      secureTextEntry
      autoCapitalize="none"
      autoComplete="current-password"
      maxLength={200}
    />
  );
  const vazgec = <Button baslik="Vazgeç" tur="ikincil" onPress={sifirla} />;

  return (
    <View style={{ gap: spacing.s }}>
      <Text style={st.baslik}>Doğrulama uygulaması</Text>
      <Text style={st.metin}>
        {acik
          ? "Açık: girişte e-posta kodu yerine uygulamanızdaki kod soruluyor."
          : "Giriş kodunu e-posta yerine Google Authenticator, Microsoft Authenticator gibi bir uygulamadan alın."}
      </Text>
      {kodlar.length ? <RecoveryCodeList kodlar={kodlar} eposta={eposta} onKaydedildi={() => setKodlar([])} /> : null}

      {adim === "bos" ? (
        <Button
          baslik={acik ? "Uygulamayı kapat" : "Uygulama ekle"}
          tur="ikincil"
          ikon="phone-portrait-outline"
          onPress={() => setAdim(acik ? "kapat" : "parola")}
        />
      ) : null}

      {adim === "parola" ? (
        <>
          {parolaAlani}
          {hata ? <Notice ton="kotu">{hata}</Notice> : null}
          <Button baslik="Devam et" yukleniyor={calisiyor} disabled={!parola} onPress={basla} />
          {vazgec}
        </>
      ) : null}

      {adim === "onay" && kurulum ? (
        <>
          <Text style={st.metin}>1. Hesabı uygulamanıza ekleyin. Uygulama açılmazsa anahtarı kopyalayıp elle ekleyin.</Text>
          <Button
            baslik="Doğrulama uygulamasında aç"
            tur="ikincil"
            ikon="open-outline"
            onPress={() => {
              Linking.openURL(kurulum.uri).catch(() => mesaj("Doğrulama uygulaması bulunamadı; anahtarı elle ekleyin.", "bilgi"));
            }}
          />
          <Text selectable style={st.anahtar}>
            {kurulum.secret.match(/.{1,4}/g)?.join(" ")}
          </Text>
          <Button baslik="Anahtarı kopyala" tur="ikincil" ikon="copy-outline" onPress={anahtariKopyala} />
          <Text style={st.metin}>2. Uygulamada görünen kodu yazın.</Text>
          <Field
            etiket="6 haneli kod"
            value={kod}
            onChangeText={(t) => setKod(t.replace(/\D/g, "").slice(0, 6))}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
          />
          {hata ? <Notice ton="kotu">{hata}</Notice> : null}
          <Button baslik="Onayla ve aç" yukleniyor={calisiyor} disabled={kod.length !== 6} onPress={onayla} />
          {vazgec}
        </>
      ) : null}

      {adim === "kapat" ? (
        <>
          {parolaAlani}
          <Field
            etiket="Uygulamadaki kod"
            value={kod}
            onChangeText={setKod}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={11}
            ipucu="Doğrulama uygulamanız yoksa bir kurtarma kodu yazın."
          />
          {hata ? <Notice ton="kotu">{hata}</Notice> : null}
          <Button baslik="Kapat" yukleniyor={calisiyor} disabled={!parola || !kod} onPress={kapat} />
          {vazgec}
        </>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  baslik: { fontSize: 15, fontWeight: "600", color: colors.murekkep900 },
  metin: { color: colors.murekkep500, fontSize: 13, lineHeight: 19 },
  anahtar: { fontFamily: "monospace", fontSize: 15, color: colors.murekkep800, letterSpacing: 1 },
});
