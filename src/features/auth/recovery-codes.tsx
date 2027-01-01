import { errorMessage } from "@/lib/errors";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { api } from "@/lib/api";
import { useToast } from "@/components/toast";
import { Field, Button, Notice } from "@/components/ui";
import { spacing, radius, colors } from "@/theme";

/**
 * Kurtarma kodları (web'deki Hesabım › Ayarlar › Kurtarma kodları). E-postaya
 * erişilemezse girişte bir kod kullanılır; her kod bir kez geçer. Yeni set
 * üretmek eskisini geçersiz kılar ve geçerli parola ister. Kodlar yalnızca
 * üretildiği anda gösterilir ve hiçbir yere kaydedilmez (bellekte tutulur).
 */
export function RecoveryCodes({
  kalan,
  eposta,
  onUretildi,
}: {
  kalan: number;
  eposta?: string;
  onUretildi: (kalan: number) => void;
}) {
  const mesaj = useToast();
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

  return (
    <View style={{ gap: spacing.s }}>
      <Text style={st.kucuk}>
        {kalan ? `${kalan} kurtarma kodu kaldı.` : "Kurtarma kodu oluşturulmadı."} E-postanıza ya da doğrulama uygulamanıza erişemezseniz girişte bu
        kodlardan birini kullanırsınız; her kod bir kez geçerlidir.
      </Text>

      {kodlar.length ? (
        <RecoveryCodeList
          kodlar={kodlar}
          eposta={eposta}
          onKaydedildi={() => {
            setKodlar([]);
            setAcik(false);
          }}
        />
      ) : acik ? (
        <View style={{ gap: spacing.s }}>
          <Field
            etiket="Parolanız"
            value={parola}
            onChangeText={setParola}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            ipucu="Yeni bir set oluşturmak eski kodları geçersiz kılar."
          />
          {hata ? <Notice ton="kotu">{hata}</Notice> : null}
          <Button baslik="Yeni kodlar oluştur" yukleniyor={uretiliyor} disabled={!parola} onPress={uret} />
          <Button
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
        <Button
          baslik={kalan ? "Kodları yenile" : "Kurtarma kodu oluştur"}
          tur="ikincil"
          ikon="key-outline"
          onPress={() => setAcik(true)}
        />
      )}
    </View>
  );
}

/** Yeni üretilen kodlar: bir kez gösterilir, kopyalanabilir. */
export function RecoveryCodeList({ kodlar, eposta, onKaydedildi }: { kodlar: string[]; eposta?: string; onKaydedildi: () => void }) {
  const mesaj = useToast();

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
    <View style={{ gap: spacing.s }}>
      <Notice>Bu kodları şimdi kaydedin; bir daha gösterilmez. Yeni bir set oluşturursanız bu kodlar geçersiz olur.</Notice>
      <View style={st.kutu}>
        {kodlar.map((k) => (
          <Text key={k} selectable style={st.kod}>
            {k}
          </Text>
        ))}
      </View>
      <Button baslik="Kodların hepsini kopyala" tur="ikincil" ikon="copy-outline" onPress={kopyala} />
      <Button baslik="Kodları kaydettim" tur="ikincil" onPress={onKaydedildi} />
    </View>
  );
}

const st = StyleSheet.create({
  kucuk: { color: colors.murekkep500, fontSize: 13, lineHeight: 19 },
  kutu: {
    backgroundColor: colors.murekkep50,
    borderRadius: radius.m,
    padding: spacing.m,
    gap: spacing.xs,
  },
  kod: { fontFamily: "monospace", fontSize: 15, color: colors.murekkep800, letterSpacing: 1 },
});
