import { errorMessage } from "@/lib/errors";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { api } from "@/lib/api";
import { Field, Button, Notice } from "@/components/ui";
import { DEMO } from "@/lib/demo";
import { spacing, colors } from "@/theme";

/**
 * Parola sıfırlama isteği. Yanıt her zaman aynı: bir e-postanın kayıtlı olup
 * olmadığı bu uçtan anlaşılamıyor (hesap sayımını engeller). Bağlantı
 * e-postayla gelir ve web sitesinde açılır; yeni parola orada belirlenir.
 */
function ParolaUnuttum() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sonuc, setSonuc] = useState("");
  const [hata, setHata] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);

  async function gonder() {
    setHata("");
    setGonderiliyor(true);
    try {
      const r = await api.post<{ message: string }>("/auth/password/forgot", { email: email.trim() });
      setSonuc(r.message);
    } catch (e) {
      setHata(errorMessage(e));
    } finally {
      setGonderiliyor(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: spacing.l, gap: spacing.m }} keyboardShouldPersistTaps="handled">
        <Text style={st.alt}>E-posta adresinize sıfırlama bağlantısı gönderelim. Bağlantı web sitesinde açılır.</Text>
        {sonuc ? (
          <>
            <Notice ton="iyi">{sonuc}</Notice>
            <Button baslik="Girişe dön" onPress={() => (router.canGoBack() ? router.back() : router.replace("/giris"))} />
          </>
        ) : (
          <>
            {hata ? <Notice ton="kotu">{hata}</Notice> : null}
            <Field
              etiket="E-posta"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="send"
              onSubmitEditing={gonder}
              maxLength={254}
            />
            <Button baslik="Bağlantı gönder" yukleniyor={gonderiliyor} disabled={!email.trim()} onPress={gonder} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  alt: { fontSize: 14, color: colors.murekkep600, lineHeight: 20 }
});

/** Tarayıcı demosunda kişisel bilgi istenmez. */
const DemoyaYonlendir = () => <Redirect href="/giris" />;

export default DEMO ? DemoyaYonlendir : ParolaUnuttum;
