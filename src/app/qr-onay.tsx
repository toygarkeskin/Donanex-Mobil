import { errorMessage } from "@/lib/errors";
import { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Redirect, useRouter } from "expo-router";
import { CameraView, useCameraPermissions } from "expo-camera";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { parsePairingToken } from "@/features/auth/pairing-qr";
import { useSession } from "@/features/auth/session";
import { useToast } from "@/components/toast";
import { Field, Button, Card, Notice, Loading } from "@/components/ui";
import { spacing, radius, colors } from "@/theme";

interface Istek {
  device: string;
  ip: string | null;
  createdAt: string;
}

/**
 * QR ile giriş onayı (web'deki /eslestir sayfasıyla aynı kurallar): başka bir
 * cihazın giriş ekranındaki QR okutulur, o cihazın bilgisi gösterilir ve
 * oradaki 2 haneli sayı yazılarak onaylanır. QR tek başına yetmez; onaylanan
 * oturum isteği açan cihaza verilir, bu telefona değil.
 */
export default function QrOnay() {
  const { kullanici, hazir } = useSession();
  const router = useRouter();
  const mesaj = useToast();
  const [izin, izinIste] = useCameraPermissions();
  const [belirtec, setBelirtec] = useState<string | null>(null);
  const [istek, setIstek] = useState<Istek | null>(null);
  const [yapistirilan, setYapistirilan] = useState("");
  const [sayi, setSayi] = useState("");
  const [hata, setHata] = useState("");
  const [isleniyor, setIsleniyor] = useState(false);

  // Kamera aynı karede art arda tetikler: kilit ve reddedilen belirteç ref'te.
  const kilit = useRef(false);
  const reddedilen = useRef<string | null>(null);

  if (hazir && !kullanici) return <Redirect href="/giris" />;

  async function okundu(veri: string, elle = false) {
    if (kilit.current || belirtec) return;
    const t = parsePairingToken(veri);
    if (!t) {
      setHata("Bu bir Donanex giriş QR kodu değil.");
      return;
    }
    // Sunucunun kabul etmediği kod kamerada durdukça yeniden gönderilmesin.
    if (!elle && reddedilen.current === t) return;
    kilit.current = true;
    setHata("");
    setIsleniyor(true);
    try {
      setIstek(await api.post<Istek>("/me/qr/inspect", { scanToken: t }));
      setBelirtec(t);
    } catch (e) {
      reddedilen.current = t;
      setHata(errorMessage(e));
    } finally {
      kilit.current = false;
      setIsleniyor(false);
    }
  }

  async function karar(approve: boolean) {
    if (!belirtec) return;
    setHata("");
    setIsleniyor(true);
    try {
      const r = await api.post<{ approved: boolean; message: string }>(
        "/me/qr/approve",
        { scanToken: belirtec, code: sayi, approve },
      );
      mesaj(r.message, "basari");
      router.back();
    } catch (e) {
      setHata(errorMessage(e));
      setSayi("");
      if (/iptal|süresi doldu|kullanıldı/i.test(errorMessage(e))) {
        setIstek(null);
        setBelirtec(null);
      }
    } finally {
      setIsleniyor(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{ padding: spacing.l, gap: spacing.l }}
        keyboardShouldPersistTaps="handled"
      >
        {hata ? <Notice ton="kotu">{hata}</Notice> : null}

        {!istek ? (
          <>
            <Text style={st.metin}>
              Yeni cihazda giriş ekranında &quot;Telefonla QR okutarak giriş
              yap&quot;ı seçin ve çıkan QR kodunu okutun.
            </Text>
            {isleniyor ? <Loading yazi="İstek kontrol ediliyor…" /> : null}
            {Platform.OS !== "web" && izin?.granted && !isleniyor ? (
              <View style={st.kameraCerceve}>
                <CameraView
                  style={{ flex: 1 }}
                  facing="back"
                  barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                  onBarcodeScanned={({ data }) => void okundu(data)}
                />
              </View>
            ) : null}
            {Platform.OS !== "web" && izin && !izin.granted ? (
              <Card style={{ gap: spacing.s }}>
                <Text style={st.metin}>
                  QR kodunu okutmak için kamera izni gerekiyor.
                </Text>
                <Button
                  baslik="Kameraya izin ver"
                  ikon="camera-outline"
                  onPress={() => void izinIste()}
                />
              </Card>
            ) : null}
            <Card style={{ gap: spacing.s }}>
              <Text style={st.kucuk}>
                Kamera kullanamıyorsanız QR bağlantısını yapıştırın:
              </Text>
              <Field
                etiket="QR bağlantısı"
                value={yapistirilan}
                onChangeText={setYapistirilan}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Button
                baslik="Bağlantıyı kontrol et"
                tur="ikincil"
                disabled={!yapistirilan.trim() || isleniyor}
                onPress={() => void okundu(yapistirilan, true)}
              />
            </Card>
          </>
        ) : (
          <>
            <Card style={{ gap: 6 }}>
              <Text style={st.baslik}>
                Bu cihaz hesabınıza giriş yapmak istiyor
              </Text>
              <Text style={st.metin}>Cihaz: {istek.device}</Text>
              <Text style={st.metin}>IP: {istek.ip ?? "—"}</Text>
              <Text style={st.kucuk}>{formatDate(istek.createdAt)}</Text>
            </Card>
            <Notice ton="uyari">
              Yalnızca şu an kendi önünüzdeki cihazda giriş yapıyorsanız
              onaylayın. Biri size QR gönderip &quot;okut&quot; dediyse
              reddedin.
            </Notice>
            <Field
              etiket="Yeni cihazda görünen sayı"
              value={sayi}
              onChangeText={(t) => setSayi(t.replace(/\D/g, "").slice(0, 2))}
              keyboardType="number-pad"
              maxLength={2}
              style={st.sayi}
            />
            <Button
              baslik="Onayla ve giriş yap"
              yukleniyor={isleniyor}
              disabled={sayi.length !== 2}
              onPress={() => void karar(true)}
            />
            <Button
              baslik="Bu ben değilim, reddet"
              tur="tehlike"
              disabled={isleniyor}
              onPress={() => void karar(false)}
            />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  baslik: { fontSize: 20, fontWeight: "700", letterSpacing: -0.4, color: colors.murekkep900 },
  metin: { fontSize: 14, color: colors.murekkep700, lineHeight: 20 },
  kucuk: { fontSize: 12, color: colors.murekkep500 },
  kameraCerceve: {
    height: 300,
    borderRadius: radius.m,
    overflow: "hidden",
    backgroundColor: "#000",
  },
  sayi: {
    fontSize: 28,
    textAlign: "center",
    letterSpacing: 8,
    fontWeight: "600",
  },
});
