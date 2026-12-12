import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Redirect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { api } from "@/lib/api";
import { VERI_DOSYASI_ONEKI } from "@/lib/veriDosyasi";
import { useOturum } from "@/state/Oturum";
import { useMesaj } from "@/components/Mesaj";
import { Alan, Buton, Kart, Uyari } from "@/components/Ui";
import { BildirimTercihleri } from "@/components/BildirimTercihleri";
import { KurtarmaKodlari } from "@/components/KurtarmaKodlari";
import { bosluk, renk } from "@/tema";

/**
 * Ayarlar (web'deki Hesabım › Ayarlar): ad ve telefon, e-posta doğrulama,
 * parola, iki adımlı doğrulama (e-posta kodu, hatırlanan cihazlar, passkey),
 * kişisel veri dökümü ve hesap silme. Açık oturumlar ve güvenlik geçmişi
 * Güvenlik ekranında.
 */
const SILME_ONAYI = "HESABIMI SİL";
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
  const [veriIniyor, setVeriIniyor] = useState(false);
  const [silmeAcik, setSilmeAcik] = useState(false);
  const [silmeParola, setSilmeParola] = useState("");
  const [silmeOnay, setSilmeOnay] = useState("");
  const [silmeHatasi, setSilmeHatasi] = useState("");
  const [siliniyor, setSiliniyor] = useState(false);
  const [sayilar, setSayilar] = useState<{
    passkeyCount: number;
    trustedDeviceCount: number;
    recoveryCodesRemaining?: number;
  } | null>(null);

  useEffect(() => {
    setAd(kullanici?.fullName ?? "");
    setTelefon(kullanici?.phone ?? "");
  }, [kullanici]);

  const sayilariYukle = useCallback(async () => {
    try {
      setSayilar(
        await api.get<{
          passkeyCount: number;
          trustedDeviceCount: number;
          recoveryCodesRemaining?: number;
        }>("/me/security"),
      );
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
      const r = await api.put<{ message?: string }>("/me/profile", {
        fullName: ad,
        phone: telefon,
      });
      await yenile();
      mesaj(r.message ?? "Bilgileriniz güncellendi.", "basari");
    } catch (e) {
      mesaj(errorMessage(e), "hata");
    } finally {
      setProfilKaydediliyor(false);
    }
  }

  async function dogrulamaGonder() {
    setDogrulamaGidiyor(true);
    try {
      const r = await api.post<{ message: string; alreadyVerified: boolean }>(
        "/me/email/verification",
        {},
      );
      if (r.alreadyVerified) await yenile();
      else setDogrulamaGitti(true);
      mesaj(r.message, "basari");
    } catch (e) {
      mesaj(errorMessage(e), "hata");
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
      await api.put<{ reauthenticate?: boolean }>("/me/password", {
        currentPassword: mevcut,
        newPassword: yeni,
      });
      /*
       * Sunucu parola değişince BÜTÜN yenileme jetonlarını iptal ediyor (bu
       * cihazınki dahil). Telefonda tarayıcı oturumu olmadığı için sessizce
       * yenilenemiyor; açıkça yeni parolayla giriş isteniyor.
       */
      await cikis();
      mesaj("Parolanız değiştirildi. Yeni parolanızla giriş yapın.", "basari");
      router.replace("/giris");
    } catch (e) {
      setParolaHatasi(errorMessage(e));
    } finally {
      setParolaKaydediliyor(false);
    }
  }

  async function cihazlariUnut() {
    try {
      const r = await api.delete<{ message?: string }>("/me/trusted-devices");
      mesaj(r?.message ?? "Hatırlanan cihazlar unutuldu.", "basari");
      await sayilariYukle();
    } catch (e) {
      mesaj(errorMessage(e), "hata");
    }
  }

  /** Kişisel veri dökümü (KVKK erişim talebi): JSON dosyası paylaşım menüsüyle (Dosyalar'a kaydet vb.). */
  async function verileriIndir() {
    setVeriIniyor(true);
    try {
      const veri = await api.get<{ generatedAt: string }>("/me/data-export");
      const dosya = new File(
        Paths.cache,
        `${VERI_DOSYASI_ONEKI}${String(veri.generatedAt).slice(0, 10)}.json`,
      );
      await dosya.write(JSON.stringify(veri, null, 2));
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(dosya.uri, {
          mimeType: "application/json",
          dialogTitle: "Verilerimi kaydet",
        });
      } else {
        mesaj(
          "Bu cihazda paylaşım açık değil; verilerinizi web sitesinden indirebilirsiniz.",
          "bilgi",
        );
      }
    } catch (e) {
      mesaj(errorMessage(e), "hata");
    } finally {
      setVeriIniyor(false);
    }
  }

  /** Hesap silme (KVKK silme talebi): kişisel veri hemen, mali kayıt 10 yıl. */
  async function hesabiSil() {
    setSilmeHatasi("");
    setSiliniyor(true);
    try {
      await api.post("/me/delete-account", {
        currentPassword: silmeParola,
        confirm: silmeOnay,
      });
      // Sunucu oturumu kapattı; cihazdaki jetonlar da silinir (sunucu çağrısı başarısız olabilir).
      await cikis().catch(() => {});
      mesaj("Hesabınız silindi.", "basari");
      router.replace("/");
    } catch (e) {
      setSilmeHatasi(errorMessage(e));
    } finally {
      setSiliniyor(false);
    }
  }

  const dogrulandi = Boolean(kullanici?.emailVerified);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{ padding: bosluk.l, gap: bosluk.l }}
        keyboardShouldPersistTaps="handled"
      >
        <Kart style={{ gap: bosluk.m }}>
          <Text style={st.baslik}>Hesap bilgileri</Text>
          <Alan
            etiket="Ad Soyad"
            value={ad}
            onChangeText={setAd}
            autoComplete="name"
            maxLength={150}
          />
          <Alan
            etiket="Telefon"
            value={telefon}
            onChangeText={setTelefon}
            keyboardType="phone-pad"
            autoComplete="tel"
            maxLength={30}
          />
          <Buton
            baslik="Bilgilerimi kaydet"
            yukleniyor={profilKaydediliyor}
            disabled={!ad.trim()}
            onPress={profilKaydet}
          />
        </Kart>

        <Kart style={{ gap: bosluk.s }}>
          <Text style={st.baslik}>E-posta</Text>
          <View style={st.satir}>
            <Text style={[st.metin, { flexShrink: 1, fontWeight: "700" }]}>
              {kullanici?.email}
            </Text>
            <Text style={[st.rozet, dogrulandi ? st.rozetIyi : st.rozetUyari]}>
              {dogrulandi ? "Doğrulandı" : "Doğrulanmadı"}
            </Text>
          </View>
          {dogrulandi ? (
            <Text style={st.kucuk}>
              Giriş kodları, sipariş ve güvenlik bildirimleri bu adrese gelir.
            </Text>
          ) : (
            <>
              <Text style={st.kucuk}>
                Kayıtta gönderilen bağlantıyı bulamıyorsanız ya da süresi (3
                gün) dolduysa yenisini isteyin; eski bağlantılar çalışmaz olur.
              </Text>
              {dogrulamaGitti ? (
                <Uyari ton="iyi">
                  Bağlantı gönderildi. E-postadaki &quot;E-postamı doğrula&quot;
                  düğmesine basın.
                </Uyari>
              ) : null}
              <Buton
                baslik={
                  dogrulamaGitti
                    ? "Yeniden gönder"
                    : "Doğrulama bağlantısı gönder"
                }
                tur="ikincil"
                yukleniyor={dogrulamaGidiyor}
                onPress={dogrulamaGonder}
              />
            </>
          )}
        </Kart>

        <Kart style={{ gap: bosluk.m }}>
          <Text style={st.baslik}>Parola</Text>
          <Text style={st.kucuk}>
            Parola değişince bütün cihazlardaki oturumlarınız kapanır; yeni
            parolanızla yeniden giriş yaparsınız.
          </Text>
          {parolaHatasi ? <Uyari ton="kotu">{parolaHatasi}</Uyari> : null}
          <Alan
            etiket="Mevcut parola"
            value={mevcut}
            onChangeText={setMevcut}
            secureTextEntry
            autoComplete="current-password"
            maxLength={200}
          />
          <Alan
            etiket="Yeni parola"
            ipucu="En az 10 karakter; harf ve rakam içermeli."
            value={yeni}
            onChangeText={setYeni}
            secureTextEntry
            autoComplete="new-password"
            maxLength={200}
          />
          <Alan
            etiket="Yeni parola (tekrar)"
            value={tekrar}
            onChangeText={setTekrar}
            secureTextEntry
            autoComplete="new-password"
            maxLength={200}
          />
          <Buton
            baslik="Parolayı değiştir"
            yukleniyor={parolaKaydediliyor}
            disabled={!mevcut || !yeni || !tekrar}
            onPress={parolaDegistir}
          />
        </Kart>

        <Kart style={{ gap: bosluk.s }}>
          <View style={st.satir}>
            <Text style={[st.baslik, { flexShrink: 1 }]}>
              İki adımlı doğrulama
            </Text>
            <Text style={[st.rozet, st.rozetIyi]}>Her zaman açık</Text>
          </View>
          <Text style={st.metin}>
            Parolayla girişte ikinci adım olarak e-postanıza 6 haneli bir kod
            gönderiyoruz; kod 10 dakika geçerli ve kod olmadan giriş
            yapılamıyor. Bu koruma kapatılamaz.
          </Text>
          <Text style={st.metin}>
            {sayilar === null
              ? '"Bu cihazı 30 gün hatırla" seçilen cihazlarda kod sorulmaz.'
              : sayilar.trustedDeviceCount
                ? `${sayilar.trustedDeviceCount} hatırlanan cihazda 30 gün boyunca kod sorulmuyor.`
                : "Hatırlanan cihaz yok: her girişte kod soruluyor."}
          </Text>
          {sayilar?.trustedDeviceCount ? (
            <Buton
              baslik="Hatırlanan cihazları unut"
              tur="ikincil"
              kucuk
              onPress={cihazlariUnut}
            />
          ) : null}
          {sayilar ? (
            <Text style={st.kucuk}>
              {sayilar.passkeyCount} passkey kayıtlı. Passkey eklemek ve
              yönetmek web sitesinde: Hesabım › Ayarlar.
            </Text>
          ) : null}
          {sayilar ? (
            <KurtarmaKodlari
              kalan={sayilar.recoveryCodesRemaining ?? 0}
              eposta={kullanici?.email}
              onUretildi={(kalan) =>
                setSayilar((o) => (o ? { ...o, recoveryCodesRemaining: kalan } : o))
              }
            />
          ) : null}
        </Kart>

        <Buton
          baslik="Açık oturumlar ve güvenlik geçmişi"
          tur="ikincil"
          ikon="shield-checkmark-outline"
          onPress={() => router.push("/guvenlik")}
        />

        <BildirimTercihleri />

        <Kart style={{ gap: bosluk.s }}>
          <Text style={st.baslik}>Verilerim</Text>
          <Text style={st.metin}>
            Hesabınıza bağlı kişisel verilerinizin bir kopyası (JSON): hesap ve
            adresler, siparişler, iade ve garanti talepleri, yorumlar, destek
            talepleri, bildirimler ve güvenlik geçmişi. Parola ve oturum
            anahtarları dosyada yer almaz.
          </Text>
          <Buton
            baslik="Verilerimi indir"
            tur="ikincil"
            ikon="download-outline"
            yukleniyor={veriIniyor}
            onPress={verileriIndir}
          />
          <Text style={st.kucuk}>İndirme güvenlik geçmişinize kaydedilir.</Text>
        </Kart>

        <Kart style={{ gap: bosluk.m }}>
          <Text style={[st.baslik, { color: renk.kirmizi }]}>Hesabımı sil</Text>
          <Text style={st.metin}>
            Adınız, e-postanız, telefonunuz, adresleriniz, oturumlarınız ve
            bildirimleriniz silinir; siparişlerinizdeki ad, telefon ve açık
            adres anonimleşir. Yasal yükümlülük gereği sipariş ve ödeme
            tutarları 10 yıl, kimliğinizle ilişkilendirilmeden saklanır. Bu
            işlem geri alınamaz.
          </Text>
          <Text style={st.kucuk}>
            Tamamlanmamış siparişiniz, açık iade ya da garanti talebiniz varsa
            ya da bir mağazanın sahibiyseniz önce bunların tamamlanması gerekir.
          </Text>
          {silmeAcik ? (
            <>
              {silmeHatasi ? <Uyari ton="kotu">{silmeHatasi}</Uyari> : null}
              <Alan
                etiket="Mevcut parola"
                value={silmeParola}
                onChangeText={setSilmeParola}
                secureTextEntry
                autoComplete="current-password"
                maxLength={200}
              />
              <Alan
                etiket={`Onaylamak için "${SILME_ONAYI}" yazın`}
                value={silmeOnay}
                onChangeText={setSilmeOnay}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={30}
              />
              <Buton
                baslik="Hesabımı kalıcı olarak sil"
                tur="tehlike"
                yukleniyor={siliniyor}
                disabled={
                  !silmeParola ||
                  silmeOnay.trim().toLocaleUpperCase("tr-TR") !== SILME_ONAYI
                }
                onPress={hesabiSil}
              />
              <Buton
                baslik="Vazgeç"
                tur="hayalet"
                onPress={() => {
                  setSilmeAcik(false);
                  setSilmeParola("");
                  setSilmeOnay("");
                  setSilmeHatasi("");
                }}
              />
            </>
          ) : (
            <Buton
              baslik="Hesabımı silmek istiyorum"
              tur="ikincil"
              onPress={() => setSilmeAcik(true)}
            />
          )}
        </Kart>
        <View
          style={{
            flexDirection: "row",
            gap: 6,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons
            name="lock-closed-outline"
            size={14}
            color={renk.murekkep500}
          />
          <Text style={st.kucuk}>
            Değişiklikler bütün cihazlarınızda geçerli.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  baslik: { fontSize: 17, fontWeight: "600", color: renk.murekkep900 },
  metin: { fontSize: 14, color: renk.murekkep700, lineHeight: 20 },
  kucuk: { fontSize: 13, color: renk.murekkep500, lineHeight: 19 },
  satir: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  rozet: {
    fontSize: 12,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: "hidden",
  },
  rozetIyi: { backgroundColor: renk.yesilAcik, color: renk.yesil },
  rozetUyari: { backgroundColor: renk.amberAcik, color: "#92400e" },
});
