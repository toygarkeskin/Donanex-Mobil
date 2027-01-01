import { errorMessage } from "@/lib/errors";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSession, type CodeRequired } from "@/features/auth/session";
import { useToast } from "@/components/toast";
import { Field, Button, Notice } from "@/components/ui";
import { DEMO } from "@/lib/demo";
import { spacing, radius, colors } from "@/theme";

/**
 * İki adımlı giriş: parola, ardından e-postaya gelen ya da (açıksa) doğrulama
 * uygulamasındaki 6 haneli kod. Uygulamaya erişemeyen kodu e-postayla
 * isteyebilir. Kod alanı "one-time-code" olarak işaretli: iOS ve Android e-postadaki kodu
 * klavyenin üstünde öneriyor.
 */
function ParolaylaGiris() {
  const router = useRouter();
  const oturum = useSession();
  const mesaj = useToast();
  const [email, setEmail] = useState("");
  const [parola, setParola] = useState("");
  const [bekleyen, setBekleyen] = useState<CodeRequired | null>(null);
  const uygulamaKodu = bekleyen?.method === "totp";
  const [kod, setKod] = useState("");
  // Koda erişilemiyorsa: kurtarma kodu ("ABCD-EFGH", web'de Ayarlar'da üretilir).
  const [kurtarma, setKurtarma] = useState(false);
  const [kurtarmaKodu, setKurtarmaKodu] = useState("");
  const kurtarmaTam = /^[A-Za-z2-9]{8}$/.test(
    kurtarmaKodu.replace(/[\s-]+/g, ""),
  );
  const [hata, setHata] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [bekleme, setBekleme] = useState(0);
  const kodAlani = useRef<ComponentRef<typeof TextInput>>(null);
  const parolaAlani = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (bekleme <= 0) return;
    const t = setTimeout(() => setBekleme(bekleme - 1), 1000);
    return () => clearTimeout(t);
  }, [bekleme]);

  function bitti() {
    mesaj("Giriş yapıldı.", "basari");
    // Doğrudan bu ekrana gelindiyse (bağlantı, web) geri gidilecek ekran yok.
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  async function parolaGonder() {
    setHata("");
    setGonderiliyor(true);
    try {
      const sonuc = await oturum.parolaGonder(email.trim(), parola);
      if (!sonuc) return bitti();
      setBekleyen(sonuc);
      setKod("");
      // Her yeni giriş kod ekranıyla başlar; önceki denemenin kurtarma ekranı kalmaz.
      setKurtarma(false);
      setKurtarmaKodu("");
      setBekleme(sonuc.method === "totp" ? 0 : 30);
      setTimeout(() => kodAlani.current?.focus(), 250);
    } catch (e) {
      setHata(errorMessage(e));
    } finally {
      setGonderiliyor(false);
    }
  }

  async function kodGonder(deger = kod) {
    if (!bekleyen || gonderiliyor) return;
    if (kurtarma ? !kurtarmaTam : deger.length !== 6) return;
    setHata("");
    setGonderiliyor(true);
    try {
      await oturum.kodGonder(
        bekleyen.challengeId,
        kurtarma ? kurtarmaKodu : deger,
        kurtarma,
      );
      bitti();
    } catch (e) {
      setHata(errorMessage(e));
      setKod("");
      setKurtarmaKodu("");
      // Kod öldüyse (süre ya da deneme sınırı) parola adımına dönülüyor.
      if (/yeniden giriş/i.test(errorMessage(e))) setBekleyen(null);
      else kodAlani.current?.focus();
    } finally {
      setGonderiliyor(false);
    }
  }

  async function yenidenGonder() {
    if (!bekleyen) return;
    setHata("");
    try {
      setBekleme(await oturum.koduYenidenGonder(bekleyen.challengeId));
      // Uygulama kodu yerine e-posta kodu istendi: ekran artık e-postadaki kodu soruyor.
      setBekleyen({ ...bekleyen, method: "email" });
      setKod("");
      mesaj(uygulamaKodu ? "Kod e-postanıza gönderildi." : "Yeni kod gönderildi.", "basari");
    } catch (e) {
      setHata(errorMessage(e));
      if (/yeniden giriş/i.test(errorMessage(e))) setBekleyen(null);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={st.kap}
        keyboardShouldPersistTaps="handled"
      >
        {!bekleyen ? (
          <>
            <Text style={st.baslik}>Hesabınıza girin</Text>
            <Text style={st.alt}>
              Siparişlerinizi takip edin, yorum yazın, satıcılara soru sorun.
            </Text>
            {hata ? <Notice ton="kotu">{hata}</Notice> : null}
            <Field
              etiket="E-posta"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => parolaAlani.current?.focus()}
              maxLength={254}
            />
            <Field
              ref={parolaAlani}
              etiket="Parola"
              value={parola}
              onChangeText={setParola}
              secureTextEntry
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={parolaGonder}
              maxLength={200}
            />
            <Pressable
              onPress={() => router.push("/parola-unuttum")}
              style={{ alignSelf: "flex-end" }}
              hitSlop={8}
              accessibilityRole="link"
            >
              <Text style={st.link}>Parolamı unuttum</Text>
            </Pressable>
            <Button
              baslik="Devam et"
              yukleniyor={gonderiliyor}
              disabled={!email || !parola}
              onPress={parolaGonder}
            />
            <Pressable
              onPress={() => router.replace("/kayit")}
              style={{ alignSelf: "center", padding: 8 }}
              accessibilityRole="link"
            >
              <Text style={st.link}>Hesabınız yok mu? Kayıt olun</Text>
            </Pressable>
          </>
        ) : (
          <>
            {kurtarma ? (
              <>
                <Text style={st.baslik}>Kurtarma kodu</Text>
                <Text style={st.alt}>
                  Kurtarma kodlarınızdan birini girin. Her kod bir kez
                  kullanılır; girişten sonra diğer cihazlardaki oturumlarınız
                  güvenlik için kapatılır.
                </Text>
                {hata ? <Notice ton="kotu">{hata}</Notice> : null}
                <TextInput
                  value={kurtarmaKodu}
                  onChangeText={(t) =>
                    setKurtarmaKodu(t.toUpperCase().slice(0, 11))
                  }
                  autoCapitalize="characters"
                  autoCorrect={false}
                  autoComplete="off"
                  maxLength={11}
                  placeholder="ABCD-EFGH"
                  placeholderTextColor={colors.murekkep300}
                  style={st.kod}
                  accessibilityLabel="Kurtarma kodu"
                />
                <Button
                  baslik="Kurtarma koduyla giriş yap"
                  yukleniyor={gonderiliyor}
                  disabled={!kurtarmaTam}
                  onPress={() => kodGonder()}
                />
                <View style={st.altSatir}>
                  <Pressable
                    onPress={() => setBekleyen(null)}
                    hitSlop={8}
                    accessibilityRole="button"
                  >
                    <Text style={st.ikincil}>← Farklı hesap</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setKurtarma(false);
                      setHata("");
                    }}
                    hitSlop={8}
                    accessibilityRole="button"
                  >
                    <Text style={st.link}>{uygulamaKodu ? "Uygulama koduna dön" : "E-posta koduna dön"}</Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <>
                <Text style={st.baslik}>Doğrulama kodu</Text>
                {uygulamaKodu ? (
                  <Text style={st.alt}>Doğrulama uygulamanızda Donanex için görünen 6 haneli kodu girin.</Text>
                ) : (
                  <Text style={st.alt}>
                    <Text style={{ fontWeight: "700", color: colors.murekkep800 }}>{bekleyen.maskedEmail}</Text> adresine 6
                    haneli bir kod gönderdik. Kod 10 dakika geçerli.
                  </Text>
                )}
                {hata ? <Notice ton="kotu">{hata}</Notice> : null}
                <TextInput
                  ref={kodAlani}
                  value={kod}
                  onChangeText={(t) => {
                    const temiz = t.replace(/\D/g, "").slice(0, 6);
                    setKod(temiz);
                    if (temiz.length === 6) void kodGonder(temiz);
                  }}
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="000000"
                  placeholderTextColor={colors.murekkep300}
                  style={st.kod}
                  accessibilityLabel="Doğrulama kodu"
                />
                <Text style={st.ipucu}>
                  {uygulamaKodu
                    ? "Kod 30 saniyede bir değişir. Kabul edilmezse telefonunuzun saatinin otomatik olduğuna bakın."
                    : "E-postayı göremiyorsanız gereksiz klasörüne bakın."}
                </Text>
                <Button
                  baslik="Giriş yap"
                  yukleniyor={gonderiliyor}
                  disabled={kod.length !== 6}
                  onPress={() => kodGonder()}
                />
                <View style={st.altSatir}>
                  <Pressable
                    onPress={() => setBekleyen(null)}
                    hitSlop={8}
                    accessibilityRole="button"
                  >
                    <Text style={st.ikincil}>← Farklı hesap</Text>
                  </Pressable>
                  <Pressable
                    onPress={yenidenGonder}
                    disabled={bekleme > 0}
                    hitSlop={8}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[
                        st.link,
                        bekleme > 0 && { color: colors.murekkep400 },
                      ]}
                    >
                      {bekleme > 0
                        ? `Yeni kod (${bekleme} sn)`
                        : uygulamaKodu
                          ? "Kodu e-postayla gönder"
                          : "Kodu yeniden gönder"}
                    </Text>
                  </Pressable>
                </View>
                <Pressable
                  onPress={() => {
                    setKurtarma(true);
                    setKurtarmaKodu("");
                    setHata("");
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                  style={{ alignSelf: "center", marginTop: 8 }}
                >
                  <Text style={st.ikincil}>
                    {uygulamaKodu ? "Uygulamaya ve e-postanıza erişemiyor musunuz?" : "E-postanıza erişemiyor musunuz?"}{" "}
                    <Text style={st.link}>Kurtarma kodu kullanın</Text>
                  </Text>
                </Pressable>
              </>
            )}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Tarayıcı demosu: parola sorulmaz, örnek müşteri hesabı salt okunur açılır. */
function DemoGiris() {
  const router = useRouter();
  const { demoGiris, hazir } = useSession();
  const mesaj = useToast();
  const [hata, setHata] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);

  async function gir() {
    setHata("");
    setGonderiliyor(true);
    try {
      await demoGiris();
      mesaj("Demo hesabı açıldı.", "basari");
      router.replace("/hesap");
    } catch (e) {
      setHata(errorMessage(e));
    } finally {
      setGonderiliyor(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={st.kap}>
      <Text style={st.baslik}>Demo hesabı</Text>
      <Text style={st.alt}>
        Parola gerekmez. Örnek bir müşterinin siparişlerini, bildirimlerini ve ayarlarını gezersiniz. Hiçbir değişiklik kaydedilmez.
      </Text>
      {hata ? <Notice ton="kotu">{hata}</Notice> : null}
      <Button baslik="Müşteri olarak gez" yukleniyor={gonderiliyor} disabled={!hazir} onPress={gir} />
      <Text style={st.ipucu}>Kişiler ve siparişler örnektir. IP adresiniz demo oturumuna yazılmaz.</Text>
    </ScrollView>
  );
}

export default DEMO ? DemoGiris : ParolaylaGiris;

const st = StyleSheet.create({
  kap: { padding: spacing.xl, gap: spacing.l },
  baslik: { fontSize: 32, fontWeight: "700", letterSpacing: -0.8, color: colors.murekkep900 },
  alt: { fontSize: 15, color: colors.murekkep500, lineHeight: 22 },
  link: { color: colors.marka600, fontWeight: "700", fontSize: 14 },
  ikincil: { color: colors.murekkep500, fontWeight: "600", fontSize: 14 },
  kod: {
    height: 64,
    borderWidth: 1,
    borderColor: colors.murekkep200,
    borderRadius: radius.l,
    backgroundColor: colors.beyaz,
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: 12,
    textAlign: "center",
    color: colors.murekkep900,
    fontVariant: ["tabular-nums"],
  },
  ipucu: { fontSize: 12, color: colors.murekkep500, marginTop: -8 },
  altSatir: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
