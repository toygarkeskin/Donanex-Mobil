import { errorMessage } from "@/lib/errors";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { useSession } from "@/features/auth/session";
import { useToast } from "@/components/toast";
import { Field, Button, Notice } from "@/components/ui";
import { DEMO } from "@/lib/demo";
import { spacing, colors } from "@/theme";

/** Kayıt: hesap açılınca oturum da açılıyor; misafir sepeti hesaba taşınıyor. */
function Kayit() {
  const router = useRouter();
  const { kayitOl } = useSession();
  const mesaj = useToast();
  const [ad, setAd] = useState("");
  const [email, setEmail] = useState("");
  const [parola, setParola] = useState("");
  const [hata, setHata] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);

  async function gonder() {
    setHata("");
    setGonderiliyor(true);
    try {
      await kayitOl(ad.trim(), email.trim(), parola);
      mesaj("Hesabınız oluşturuldu. E-postanızı doğrulamayı unutmayın.", "basari");
      // Doğrudan bu ekrana gelindiyse (bağlantı, web) geri gidilecek ekran yok.
      if (router.canGoBack()) router.back();
      else router.replace("/");
    } catch (e) {
      setHata(errorMessage(e));
    } finally {
      setGonderiliyor(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={st.kap} keyboardShouldPersistTaps="handled">
        <Text style={st.baslik}>Hesap oluşturun</Text>
        <Text style={st.alt}>Sepetiniz korunur, siparişlerinizi takip kodu olmadan görürsünüz.</Text>
        {hata ? <Notice ton="kotu">{hata}</Notice> : null}
        <Field etiket="Ad soyad" value={ad} onChangeText={setAd} autoComplete="name" textContentType="name" maxLength={120} />
        <Field
          etiket="E-posta"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          maxLength={254}
        />
        <Field
          etiket="Parola"
          value={parola}
          onChangeText={setParola}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          ipucu="En az 10 karakter; harf ve rakam içersin."
          maxLength={200}
        />
        <Button baslik="Kayıt ol" yukleniyor={gonderiliyor} disabled={!ad || !email || !parola} onPress={gonder} />
        <Pressable onPress={() => router.replace("/giris")} style={{ alignSelf: "center", padding: 8 }} accessibilityRole="link">
          <Text style={st.link}>Zaten hesabınız var mı? Giriş yapın</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  kap: { padding: spacing.xl, gap: spacing.l },
  baslik: { fontSize: 32, fontWeight: "700", letterSpacing: -0.8, color: colors.murekkep900 },
  alt: { fontSize: 15, color: colors.murekkep500, lineHeight: 22 },
  link: { color: colors.marka600, fontWeight: "700", fontSize: 14 }
});

/** Tarayıcı demosunda kişisel bilgi istenmez. */
const DemoyaYonlendir = () => <Redirect href="/giris" />;

export default DEMO ? DemoyaYonlendir : Kayit;
