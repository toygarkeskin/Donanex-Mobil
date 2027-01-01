import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { confirmAction } from "@/lib/confirm";
import { PasskeyManager } from "@/features/auth/passkey-manager";
import { useSession } from "@/features/auth/session";
import { useToast } from "@/components/toast";
import { Button, Card, Loading, LoadError } from "@/components/ui";
import { spacing, radius, colors } from "@/theme";

interface Oturum {
  id: string;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  lastActiveAt: string;
  clients: string[];
  current: boolean;
}
interface Bakis {
  score: number;
  level: "iyi" | "orta" | "zayif";
  checks: { key: string; label: string; passed: boolean; advice: string }[];
  sessions: Oturum[];
  passkeyCount: number;
  trustedDeviceCount: number;
  events: { id: string; action: string; createdAt: string; method: string | null; ip: string | null }[];
}

const OLAY: Record<string, string> = {
  "user.signed_in": "Giriş yapıldı",
  "user.password_changed": "Parola değiştirildi",
  "user.password_reset": "Parola sıfırlandı",
  "user.login_code_locked": "Giriş kodu kilitlendi",
  "user.passkey_added": "Passkey eklendi",
  "user.passkey_removed": "Passkey silindi",
  "user.passkey_renamed": "Passkey adlandırıldı",
  "user.passkey_failed": "Başarısız passkey denemesi",
  "user.session_revoked": "Bir oturum kapatıldı",
  "user.other_sessions_revoked": "Diğer oturumlar kapatıldı",
  "user.trusted_devices_forgotten": "Hatırlanan cihazlar unutuldu",
  "user.signin_failed": "Hatalı parolayla giriş denemesi",
  "user.signin_blocked": "Askıdaki hesaba giriş denemesi",
  "user.signin_throttled": "Çok fazla deneme: giriş bekletildi",
  "user.sessions_revoked_by_admin": "Yönetici bütün oturumları kapattı",
  "user.recovery_codes_generated": "Kurtarma kodları yenilendi",
  "user.data_exported": "Kişisel veriler indirildi",
  "user.recovery_code_used": "Kurtarma koduyla giriş yapıldı",
  "user.totp_enabled": "Doğrulama uygulaması açıldı",
  "user.totp_disabled": "Doğrulama uygulaması kapatıldı",
  "user.device_pairing_approved": "QR ile yeni cihaza giriş onaylandı",
  "user.device_pairing_denied": "QR giriş isteği reddedildi"
};

function cihaz(o: { userAgent: string | null; clients?: string[] }) {
  const s = o.userAgent ?? "";
  if (o.clients?.includes("donanex-mobil")) return "Donanex Mobil";
  const sistem = /iPhone|iPad/.test(s) ? "iPhone/iPad" : /Android/.test(s) ? "Android" : /Mac OS X/.test(s) ? "Mac" : /Windows/.test(s) ? "Windows" : "";
  const tarayici = /Edg\//.test(s) ? "Edge" : /Chrome\//.test(s) ? "Chrome" : /Firefox\//.test(s) ? "Firefox" : /Safari\//.test(s) ? "Safari" : "";
  return [sistem, tarayici].filter(Boolean).join(" · ") || "Bilinmeyen cihaz";
}

/**
 * Güvenlik merkezi (web'deki Hesabım > Güvenlik): puan, açık oturumlar,
 * son olaylar. Değiştirilebilen ayarlar (parola, e-posta doğrulama,
 * hatırlanan cihazlar) Ayarlar ekranında. Passkey ekleme web'de: Expo Go
 * passkey desteklemiyor (yerel modül ve alan adı ilişkilendirmesi gerekiyor).
 */
export default function Guvenlik() {
  const { kullanici, hazir } = useSession();
  const router = useRouter();
  const mesaj = useToast();
  const [veri, setVeri] = useState<Bakis | null>(null);
  const [hata, setHata] = useState("");
  const [yenileniyor, setYenileniyor] = useState(false);

  const yukle = useCallback(async () => {
    setHata("");
    try {
      setVeri(await api.get<Bakis>("/me/security"));
    } catch (e) {
      setHata(errorMessage(e));
      mesaj(errorMessage(e), "hata");
    }
  }, [mesaj]);

  useEffect(() => {
    if (kullanici) void yukle();
  }, [kullanici, yukle]);

  if (hazir && !kullanici) return <Redirect href="/giris" />;
  if (!veri)
    return hata ? <LoadError baslik="Güvenlik bilgileri yüklenemedi" mesaj={hata} onTekrar={() => void yukle()} /> : <Loading />;

  const seviyeRengi = veri.level === "iyi" ? colors.yesil : veri.level === "orta" ? "#b45309" : colors.kirmizi;

  const kapat = (o: Oturum) =>
    confirmAction("Oturum kapatılsın mı?", `${cihaz(o)} bir sonraki işleminde çıkış yapmış olacak.`, "Kapat", async () => {
      try {
        await api.delete(`/me/sessions/${o.id}`);
        mesaj("Oturum kapatıldı.", "basari");
        await yukle();
      } catch (e) {
        mesaj(errorMessage(e), "hata");
      }
    });

  const digerleri = () =>
    confirmAction("Diğer oturumlar kapatılsın mı?", "Bu telefon dışındaki bütün oturumlar kapanır.", "Hepsini kapat", async () => {
      try {
        const r = await api.post<{ revoked: number }>("/me/sessions/revoke-others", {});
        mesaj(r.revoked ? `${r.revoked} oturum kapatıldı.` : "Kapatılacak başka oturum yok.", "basari");
        await yukle();
      } catch (e) {
        mesaj(errorMessage(e), "hata");
      }
    });

  return (
    <ScrollView
      contentContainerStyle={{ padding: spacing.l, gap: spacing.l }}
      refreshControl={
        <RefreshControl
          refreshing={yenileniyor}
          onRefresh={async () => {
            setYenileniyor(true);
            await yukle();
            setYenileniyor(false);
          }}
          tintColor={colors.marka600}
        />
      }
    >
      <Card style={{ gap: spacing.s }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.m }}>
          <View style={[st.puan, { borderColor: seviyeRengi }]} accessible accessibilityLabel={`Güvenlik puanı ${veri.score} / 100`}>
            <Text style={st.puanYazi}>{veri.score}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.baslik}>Güvenlik puanı</Text>
            <Text style={{ color: seviyeRengi, fontWeight: "700" }}>{veri.level === "iyi" ? "İyi" : veri.level === "orta" ? "Orta" : "Zayıf"}</Text>
          </View>
        </View>
        {veri.checks.map((c) => (
          <View key={c.key} style={{ flexDirection: "row", gap: 8 }}>
            <Ionicons name={c.passed ? "checkmark-circle" : "alert-circle"} size={18} color={c.passed ? colors.yesil : "#b45309"} />
            <Text style={[st.metin, { flex: 1 }]}>{c.passed ? c.label : c.advice}</Text>
          </View>
        ))}
      </Card>

      <Card style={{ gap: spacing.s }}>
        <Text style={st.baslik}>Açık oturumlar</Text>
        {veri.sessions.map((o) => (
          <View key={o.id} style={st.oturum}>
            <Ionicons name={o.clients.includes("donanex-mobil") ? "phone-portrait-outline" : "desktop-outline"} size={20} color={colors.marka600} />
            <View style={{ flex: 1 }}>
              <Text style={st.oturumAd}>
                {cihaz(o)}
                {o.current ? "  · Bu cihaz" : ""}
              </Text>
              <Text style={st.kucuk}>
                {o.ip ?? "IP yok"} · Son etkinlik {formatDate(o.lastActiveAt)}
              </Text>
            </View>
            {!o.current ? <Button baslik="Kapat" tur="hayalet" kucuk onPress={() => kapat(o)} /> : null}
          </View>
        ))}
        {veri.sessions.length > 1 ? <Button baslik="Diğerlerinin hepsini kapat" tur="ikincil" onPress={digerleri} /> : null}
      </Card>

      <Card style={{ gap: 6 }}>
        <Text style={st.baslik}>Giriş yöntemleri</Text>
        <Text style={st.metin}>
          {veri.passkeyCount} passkey, {veri.trustedDeviceCount} hatırlanan cihaz. Parola, e-posta doğrulama ve iki adımlı
          doğrulama Ayarlar ekranında.
        </Text>
        <Button baslik="Ayarlar" tur="ikincil" kucuk ikon="settings-outline" onPress={() => router.push("/ayarlar")} />
      </Card>

      <PasskeyManager onDegisti={yukle} />

      <Card style={{ gap: spacing.s }}>
        <Text style={st.baslik}>Son güvenlik olayları</Text>
        {veri.events.length === 0 ? <Text style={st.kucuk}>Henüz kayıt yok.</Text> : null}
        {veri.events.map((e) => (
          <View key={e.id}>
            <Text style={st.metin}>{OLAY[e.action] ?? e.action}</Text>
            <Text style={st.kucuk}>
              {formatDate(e.createdAt)} · {e.ip ?? "IP yok"}
            </Text>
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  puan: { width: 64, height: 64, borderRadius: 32, borderWidth: 5, alignItems: "center", justifyContent: "center" },
  puanYazi: { fontSize: 20, fontWeight: "600", color: colors.murekkep900 },
  baslik: { fontSize: 20, fontWeight: "700", letterSpacing: -0.4, color: colors.murekkep900 },
  metin: { fontSize: 14, color: colors.murekkep700, lineHeight: 20 },
  kucuk: { fontSize: 12, color: colors.murekkep500 },
  oturum: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.s,
    borderWidth: 1,
    borderColor: colors.murekkep100,
    borderRadius: radius.m,
    padding: spacing.s
  },
  oturumAd: { fontSize: 14, fontWeight: "700", color: colors.murekkep900 }
});
