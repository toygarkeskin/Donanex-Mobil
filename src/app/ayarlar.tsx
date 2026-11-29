import { useCallback, useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/lib/api";
import { useOturum } from "@/state/Oturum";
import { useMesaj } from "@/components/Mesaj";
import { Alan, Buton, Kart, Uyari } from "@/components/Ui";
import { bosluk, renk } from "@/tema";

/**
 * Ayarlar (web'deki Hesabım › Ayarlar): ad ve telefon, e-posta doğrulama,
 * parola, iki adımlı doğrulama (e-posta kodu, hatırlanan cihazlar, passkey).
 * Açık oturumlar ve güvenlik geçmişi Güvenlik ekranında.
 */
export default function Ayarlar() {
  const { kullanici, hazir, yenile, cikis } = useOturum();
  const router = useRouter();
  const mesaj = useMesaj();
  const [ad, setAd] = useState("");
  const [telefon, setTelefon] = useState("");
  const [profilKaydediliyor, setProfilKaydediliyor] = useState(false);
  const [mevcut, setMevcut] = useState("");
  const [yeni, setYeni] = useState("");
  const [tekrar, setTekrar] = useState("");
  const [parolaHatasi, setParolaHatasi] = useState("");
  const [parolaKaydediliyor, setParolaKaydediliyor] = useState(false);
  const [dogrulamaGidiyor, setDogrulamaGidiyor] = useState(false);
  const [dogrulamaGitti, setDogrulamaGitti] = useState(false);
  const [sayilar, setSayilar] = useState<{ passkeyCount: number; trustedDeviceCount: number; recoveryCodesRemaining?: number } | null>(null);

  useEffect(() => {
    setAd(kullanici?.fullName ?? "");
    setTelefon(kullanici?.phone ?? "");
  }, [kullanici]);

  const sayilariYukle = useCallback(async () => {
    try {
      setSayilar(await api.get<{ passkeyCount: number; trustedDeviceCount: number; recoveryCodesRemaining?: number }>("/me/security"));
    } catch {
      setSayilar(null);
    }
  }, []);

  useEffect(() => {
    if (kullanici) void sayilariYukle();
  }, [kullanici, sayilariYukle]);

  if (hazir && !kullanici) return <Redirect href="/giris" />;

  async function profilKaydet() {
    setProfilKaydediliyor(true);
    try {
      const r = await api.put<{ message?: string }>("/me/profile", { fullName: ad, phone: telefon });
      await yenile();
      mesaj(r.message ?? "Bilgileriniz güncellendi.", "basari");
    } catch (e: any) {
      mesaj(e.message, "hata");
    } finally {
      setProfilKaydediliyor(false);
    }
  }

  async function dogrulamaGonder() {
    setDogrulamaGidiyor(true);
    try {
      const r = await api.post<{ message: string; alreadyVerified: boolean }>("/me/email/verification", {});
      if (r.alreadyVerified) await yenile();
      else setDogrulamaGitti(true);
      mesaj(r.message, "basari");
    } catch (e: any) {
      mesaj(e.message, "hata");
    } finally {
      setDogrulamaGidiyor(false);
    }
  }

  async function parolaDegistir() {
    setParolaHatasi("");
    if (yeni !== tekrar) {
      setParolaHatasi("Yeni parolalar birbiriyle aynı değil.");
      return;
    }
    setParolaKaydediliyor(true);
    try {
      await api.put<{ reauthenticate?: boolean }>("/me/password", { currentPassword: mevcut, newPassword: yeni });
      /*
       * Sunucu parola değişince BÜTÜN yenileme jetonlarını iptal ediyor (bu
       * cihazınki dahil). Telefonda tarayıcı oturumu olmadığı için sessizce
       * yenilenemiyor; açıkça yeni parolayla giriş isteniyor.
       */
      await cikis();
      mesaj("Parolanız değiştirildi. Yeni parolanızla giriş yapın.", "basari");
      router.replace("/giris");
    } catch (e: any) {
      setParolaHatasi(e.message);
    } finally {
      setParolaKaydediliyor(false);
    }
  }

  async function cihazlariUnut() {
    try {
      const r = await api.delete<{ message?: string }>("/me/trusted-devices");
      mesaj(r?.message ?? "Hatırlanan cihazlar unutuldu.", "basari");
      await sayilariYukle();
    } catch (e: any) {
      mesaj(e.message, "hata");
    }
  }

  const dogrulandi = Boolean(kullanici?.emailVerified);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: bosluk.l, gap: bosluk.l }} keyboardShouldPersistTaps="handled">
        <Kart style={{ gap: bosluk.m }}>
          <Text style={st.baslik}>Hesap bilgileri</Text>
          <Alan etiket="Ad Soyad" value={ad} onChangeText={setAd} autoComplete="name" maxLength={150} />
          <Alan etiket="Telefon" value={telefon} onChangeText={setTelefon} keyboardType="phone-pad" autoComplete="tel" maxLength={30} />
          <Buton baslik="Bilgilerimi kaydet" yukleniyor={profilKaydediliyor} disabled={!ad.trim()} onPress={profilKaydet} />
        </Kart>

        <Kart style={{ gap: bosluk.s }}>
          <Text style={st.baslik}>E-posta</Text>
          <View style={st.satir}>
            <Text style={[st.metin, { flexShrink: 1, fontWeight: "700" }]}>{kullanici?.email}</Text>
            <Text style={[st.rozet, dogrulandi ? st.rozetIyi : st.rozetUyari]}>{dogrulandi ? "Doğrulandı" : "Doğrulanmadı"}</Text>
          </View>
          {dogrulandi ? (
            <Text style={st.kucuk}>Giriş kodları, sipariş ve güvenlik bildirimleri bu adrese gelir.</Text>
          ) : (
            <>
              <Text style={st.kucuk}>
                Kayıtta gönderilen bağlantıyı bulamıyorsanız ya da süresi (3 gün) dolduysa yenisini isteyin; eski bağlantılar
                çalışmaz olur.
              </Text>
              {dogrulamaGitti ? (
                <Uyari ton="iyi">Bağlantı gönderildi. E-postadaki &quot;E-postamı doğrula&quot; düğmesine basın.</Uyari>
              ) : null}
              <Buton
                baslik={dogrulamaGitti ? "Yeniden gönder" : "Doğrulama bağlantısı gönder"}
                tur="ikincil"
                yukleniyor={dogrulamaGidiyor}
                onPress={dogrulamaGonder}
              />
            </>
          )}
        </Kart>

        <Kart style={{ gap: bosluk.m }}>
          <Text style={st.baslik}>Parola</Text>
          <Text style={st.kucuk}>Parola değişince bütün cihazlardaki oturumlarınız kapanır; yeni parolanızla yeniden giriş yaparsınız.</Text>
          {parolaHatasi ? <Uyari ton="kotu">{parolaHatasi}</Uyari> : null}
          <Alan etiket="Mevcut parola" value={mevcut} onChangeText={setMevcut} secureTextEntry autoComplete="current-password" maxLength={200} />
          <Alan
            etiket="Yeni parola"
            ipucu="En az 10 karakter; harf ve rakam içermeli."
            value={yeni}
            onChangeText={setYeni}
            secureTextEntry
            autoComplete="new-password"
            maxLength={200}
          />
          <Alan etiket="Yeni parola (tekrar)" value={tekrar} onChangeText={setTekrar} secureTextEntry autoComplete="new-password" maxLength={200} />
          <Buton
            baslik="Parolayı değiştir"
            yukleniyor={parolaKaydediliyor}
            disabled={!mevcut || !yeni || !tekrar}
            onPress={parolaDegistir}
          />
        </Kart>

        <Kart style={{ gap: bosluk.s }}>
          <View style={st.satir}>
            <Text style={[st.baslik, { flexShrink: 1 }]}>İki adımlı doğrulama</Text>
            <Text style={[st.rozet, st.rozetIyi]}>Her zaman açık</Text>
          </View>
          <Text style={st.metin}>
            Parolayla girişte ikinci adım olarak e-postanıza 6 haneli bir kod gönderiyoruz; kod 10 dakika geçerli ve kod olmadan
            giriş yapılamıyor. Bu koruma kapatılamaz.
          </Text>
          <Text style={st.metin}>
            {sayilar === null
              ? "\"Bu cihazı 30 gün hatırla\" seçilen cihazlarda kod sorulmaz."
              : sayilar.trustedDeviceCount
                ? `${sayilar.trustedDeviceCount} hatırlanan cihazda 30 gün boyunca kod sorulmuyor.`
                : "Hatırlanan cihaz yok: her girişte kod soruluyor."}
          </Text>
          {sayilar?.trustedDeviceCount ? <Buton baslik="Hatırlanan cihazları unut" tur="ikincil" kucuk onPress={cihazlariUnut} /> : null}
          {sayilar ? (
            <Text style={st.kucuk}>
              {sayilar.passkeyCount} passkey kayıtlı. Passkey eklemek ve yönetmek web sitesinde: Hesabım › Ayarlar.
            </Text>
          ) : null}
          {sayilar ? (
            <Text style={st.kucuk}>
              {sayilar.recoveryCodesRemaining
                ? `${sayilar.recoveryCodesRemaining} kurtarma kodu kaldı.`
                : "Kurtarma kodu oluşturulmadı."}{" "}
              E-postanıza erişemezseniz girişte bu kodlardan birini kullanırsınız; kodlar web sitesinde Hesabım › Ayarlar ›
              Kurtarma kodları bölümünde oluşturulur.
            </Text>
          ) : null}
        </Kart>

        <Buton baslik="Açık oturumlar ve güvenlik geçmişi" tur="ikincil" ikon="shield-checkmark-outline" onPress={() => router.push("/guvenlik")} />
        <View style={{ flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="lock-closed-outline" size={14} color={renk.murekkep500} />
          <Text style={st.kucuk}>Değişiklikler bütün cihazlarınızda geçerli.</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  baslik: { fontSize: 17, fontWeight: "800", color: renk.murekkep900 },
  metin: { fontSize: 14, color: renk.murekkep700, lineHeight: 20 },
  kucuk: { fontSize: 13, color: renk.murekkep500, lineHeight: 19 },
  satir: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  rozet: { fontSize: 12, fontWeight: "700", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: "hidden" },
  rozetIyi: { backgroundColor: renk.yesilAcik, color: renk.yesil },
  rozetUyari: { backgroundColor: renk.amberAcik, color: "#92400e" }
});
