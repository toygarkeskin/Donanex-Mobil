import { errorMessage } from "@/lib/errors";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { api } from "@/lib/api";
import { useMesaj } from "./Mesaj";
import { Alan, Buton, Uyari } from "./Ui";
import { bosluk, kose, renk } from "@/tema";

/**
 * Kurtarma kodları (web'deki Hesabım › Ayarlar › Kurtarma kodları). E-postaya
 * erişilemezse girişte bir kod kullanılır; her kod bir kez geçer. Yeni set
 * üretmek eskisini geçersiz kılar ve geçerli parola ister. Kodlar yalnızca
 * üretildiği anda gösterilir ve hiçbir yere kaydedilmez (bellekte tutulur).
 */
export function KurtarmaKodlari({
  kalan,
  eposta,
  onUretildi,
}: {
  kalan: number;
  eposta?: string;
  onUretildi: (kalan: number) => void;
}) {
  const mesaj = useMesaj();
  const [acik, setAcik] = useState(false);
  const [parola, setParola] = useState("");
  const [hata, setHata] = useState("");
  const [uretiliyor, setUretiliyor] = useState(false);
  const [kodlar, setKodlar] = useState<string[]>([]);

  async function uret() {
    setHata("");
    setUretiliyor(true);
    try {
      const r = await api.post<{ codes: string[]; remaining: number; message?: string }>("/me/recovery-codes", {
        currentPassword: parola,
      });
      setKodlar(r.codes);
      setParola("");
      onUretildi(r.remaining);
      mesaj(r.message ?? "Yeni kurtarma kodları oluşturuldu.", "basari");
    } catch (e) {
      setHata(errorMessage(e));
    } finally {
      setUretiliyor(false);
    }
  }

  async function kopyala() {
    const metin = `Donanex kurtarma kodları${eposta ? ` (${eposta})` : ""}\nHer kod bir kez kullanılır. Güvenli bir yerde saklayın.\n\n${kodlar.join("\n")}\n`;
    try {
      await Clipboard.setStringAsync(metin, { android: { isSensitive: true } });
      mesaj("Kodlar panoya kopyalandı.", "basari");
    } catch {
      mesaj("Kopyalanamadı; kodları elle not alın.", "bilgi");
    }
  }

  return (
    <View style={{ gap: bosluk.s }}>
      <Text style={st.kucuk}>
        {kalan ? `${kalan} kurtarma kodu kaldı.` : "Kurtarma kodu oluşturulmadı."} E-postanıza erişemezseniz girişte bu
        kodlardan birini kullanırsınız; her kod bir kez geçerlidir.
      </Text>

      {kodlar.length ? (
        <View style={{ gap: bosluk.s }}>
          <Uyari>
            Bu kodları şimdi kaydedin; bir daha gösterilmez. Yeni bir set oluşturursanız bu kodlar geçersiz olur.
          </Uyari>
          <View style={st.kutu}>
            {kodlar.map((k) => (
              <Text key={k} selectable style={st.kod}>
                {k}
              </Text>
            ))}
          </View>
          <Buton baslik="Kodların hepsini kopyala" tur="ikincil" ikon="copy-outline" onPress={kopyala} />
          <Buton
            baslik="Kodları kaydettim"
            tur="ikincil"
            onPress={() => {
              setKodlar([]);
              setAcik(false);
            }}
          />
        </View>
      ) : acik ? (
        <View style={{ gap: bosluk.s }}>
          <Alan
            etiket="Parolanız"
            value={parola}
            onChangeText={setParola}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            ipucu="Yeni bir set oluşturmak eski kodları geçersiz kılar."
          />
          {hata ? <Uyari ton="kotu">{hata}</Uyari> : null}
          <Buton baslik="Yeni kodlar oluştur" yukleniyor={uretiliyor} disabled={!parola} onPress={uret} />
          <Buton
            baslik="Vazgeç"
            tur="ikincil"
            onPress={() => {
              setAcik(false);
              setParola("");
              setHata("");
            }}
          />
        </View>
      ) : (
        <Buton
          baslik={kalan ? "Kodları yenile" : "Kurtarma kodu oluştur"}
          tur="ikincil"
          ikon="key-outline"
          onPress={() => setAcik(true)}
        />
      )}
    </View>
  );
}

const st = StyleSheet.create({
  kucuk: { color: renk.murekkep500, fontSize: 13, lineHeight: 19 },
  kutu: {
    backgroundColor: renk.murekkep50,
    borderRadius: kose.m,
    padding: bosluk.m,
    gap: bosluk.xs,
  },
  kod: { fontFamily: "monospace", fontSize: 15, color: renk.murekkep800, letterSpacing: 1 },
});
