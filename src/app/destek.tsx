import { errorMessage } from "@/lib/errors";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/lib/api";
import { ATTACHMENT_MAX_COUNT, formatBytes, pickAttachments, uploadAttachment, type PickedAttachment } from "@/features/support/attachments";
import { useSession } from "@/features/auth/session";
import { Field, Button, Card, Notice } from "@/components/ui";
import { DEMO } from "@/lib/demo";
import { spacing, radius, colors } from "@/theme";

/**
 * Yeni destek talebi (web'deki /destek). Misafir de yazabilir; ek yalnızca
 * GİRİŞ YAPMIŞ kullanıcıya açık — ek, talepten sonra ayrı bir istekle
 * yükleniyor ve o uç talebin sahibini soruyor (web'deki gerekçenin aynısı).
 */
function Destek() {
  const router = useRouter();
  const { kullanici } = useSession();
  const [email, setEmail] = useState("");
  const [ad, setAd] = useState("");
  const [konu, setKonu] = useState("");
  const [metin, setMetin] = useState("");
  const [ekler, setEkler] = useState<PickedAttachment[]>([]);
  const [ekHatasi, setEkHatasi] = useState("");
  const [hata, setHata] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [gonderildi, setGonderildi] = useState<{ reference: string; id: string; ekSayisi: number; yuklenemeyen: string[] } | null>(null);

  useEffect(() => {
    if (kullanici) {
      setEmail(kullanici.email);
      setAd(kullanici.fullName);
    }
  }, [kullanici]);

  async function dosyaSec() {
    setEkHatasi("");
    const { ekler: yeni, hatalar } = await pickAttachments(ATTACHMENT_MAX_COUNT - ekler.length);
    setEkler([...ekler, ...yeni].slice(0, ATTACHMENT_MAX_COUNT));
    if (hatalar.length) setEkHatasi(hatalar.join("\n"));
  }

  async function gonder() {
    setHata("");
    setGonderiliyor(true);
    try {
      const talep = await api.post<{ id: string; reference: string }>("/support/tickets", {
        email,
        fullName: ad,
        subject: konu,
        message: metin
      });
      // Biri yüklenemezse talep yine açılmış durumda; yalnızca hangisinin eksik kaldığı söyleniyor.
      const yuklenemeyen: string[] = [];
      for (const ek of ekler) {
        try {
          await uploadAttachment(talep.id, ek);
        } catch (e) {
          yuklenemeyen.push(`${ek.ad} (${errorMessage(e)})`);
        }
      }
      setGonderildi({ ...talep, ekSayisi: ekler.length - yuklenemeyen.length, yuklenemeyen });
      setKonu("");
      setMetin("");
      setEkler([]);
    } catch (e) {
      setHata(errorMessage(e));
    } finally {
      setGonderiliyor(false);
    }
  }

  if (gonderildi) {
    return (
      <ScrollView contentContainerStyle={{ padding: spacing.l, gap: spacing.m }}>
        <Notice ton="iyi">
          {`Talebiniz alındı. Talep numaranız ${gonderildi.reference}.`}
          {gonderildi.ekSayisi ? ` ${gonderildi.ekSayisi} dosya eklendi.` : ""}
          {" Yanıt e-posta adresinize gönderilecek."}
        </Notice>
        {gonderildi.yuklenemeyen.length ? (
          <Notice ton="kotu">{`Yüklenemeyen dosyalar: ${gonderildi.yuklenemeyen.join(", ")}. Talep ayrıntısından yeniden ekleyebilirsiniz.`}</Notice>
        ) : null}
        {kullanici ? (
          <Button baslik="Talebi aç" onPress={() => router.replace(`/talepler/${gonderildi.id}`)} />
        ) : null}
        <Button baslik="Yeni talep" tur="ikincil" onPress={() => setGonderildi(null)} />
      </ScrollView>
    );
  }

  const tamam = email.trim() && ad.trim() && konu.trim() && metin.trim();

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: spacing.l, gap: spacing.m }} keyboardShouldPersistTaps="handled">
        <Text style={st.alt}>Sorununuzu yazın, ekibimiz e-posta ile dönüş yapsın.</Text>
        {hata ? <Notice ton="kotu">{hata}</Notice> : null}
        <Field
          etiket="E-posta *"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          editable={!kullanici}
          maxLength={254}
        />
        <Field etiket="Ad Soyad *" value={ad} onChangeText={setAd} autoComplete="name" editable={!kullanici} maxLength={150} />
        <Field etiket="Konu *" value={konu} onChangeText={setKonu} maxLength={200} />
        <Field etiket="Mesajınız *" value={metin} onChangeText={setMetin} multiline maxLength={5000} />

        {kullanici ? (
          <Card style={{ gap: spacing.s }}>
            <Text style={st.ekBaslik}>Ekler (isteğe bağlı)</Text>
            <Text style={st.kucuk}>PNG, JPEG, WebP ya da PDF · en fazla 5 MB · en fazla {ATTACHMENT_MAX_COUNT} dosya</Text>
            {ekler.map((ek, i) => (
              <View key={ek.uri + i} style={st.ek}>
                <Ionicons name={ek.tur === "application/pdf" ? "document-text-outline" : "image-outline"} size={18} color={colors.marka600} />
                <Text style={st.ekAd} numberOfLines={1}>
                  {ek.ad} {formatBytes(ek.boyut) ? `· ${formatBytes(ek.boyut)}` : ""}
                </Text>
                <Pressable onPress={() => setEkler(ekler.filter((_, j) => j !== i))} hitSlop={8} accessibilityLabel={`${ek.ad} ekini çıkar`}>
                  <Ionicons name="close" size={18} color={colors.murekkep500} />
                </Pressable>
              </View>
            ))}
            {ekHatasi ? <Text style={{ color: colors.kirmizi, fontSize: 13 }}>{ekHatasi}</Text> : null}
            {ekler.length < ATTACHMENT_MAX_COUNT ? <Button baslik="Dosya ekle" tur="ikincil" ikon="attach" kucuk onPress={dosyaSec} /> : null}
          </Card>
        ) : (
          <Text style={st.kucuk}>Dosya eklemek için giriş yapın.</Text>
        )}

        <Button baslik="Talebi gönder" yukleniyor={gonderiliyor} disabled={!tamam} onPress={gonder} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  alt: { fontSize: 14, color: colors.murekkep600, lineHeight: 20 },
  kucuk: { fontSize: 12, color: colors.murekkep500 },
  ekBaslik: { fontSize: 14, fontWeight: "700", color: colors.murekkep900 },
  ek: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: colors.murekkep100,
    borderRadius: radius.s,
    padding: spacing.s
  },
  ekAd: { flex: 1, fontSize: 13, color: colors.murekkep800 }
});

/** Tarayıcı demosunda kişisel bilgi istenmez. */
const DemoyaYonlendir = () => <Redirect href="/giris" />;

export default DEMO ? DemoyaYonlendir : Destek;
