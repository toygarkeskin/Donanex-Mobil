import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { confirmAction } from "@/lib/confirm";
import { useToast } from "@/components/toast";
import { Button, Card, Notice } from "@/components/ui";
import { spacing, radius, colors } from "@/theme";

/*
 * Passkey'ler: listele, adlandır, sil. Yeni passkey EKLEMEK web'de: Expo Go
 * passkey kaydını desteklemiyor (yerel modül ve alan adı ilişkilendirmesi
 * gerekiyor). Parolayla giriş her zaman açık kaldığı için son passkey de
 * silinebilir.
 */
interface Passkey {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
  backedUp?: boolean;
}

export function PasskeyManager({ onDegisti }: { onDegisti?: () => void }) {
  const mesaj = useToast();
  const [liste, setListe] = useState<Passkey[] | null>(null);
  const [hata, setHata] = useState("");
  const [duzenlenen, setDuzenlenen] = useState<string | null>(null);
  const [yeniAd, setYeniAd] = useState("");

  const yukle = useCallback(async () => {
    setHata("");
    try {
      setListe((await api.get<{ items: Passkey[] }>("/me/passkeys")).items);
    } catch (e) {
      setHata(errorMessage(e, "Yüklenemedi."));
    }
  }, []);

  useEffect(() => {
    void yukle();
  }, [yukle]);

  async function adKaydet(p: Passkey) {
    try {
      await api.patch(`/me/passkeys/${p.id}`, { name: yeniAd.trim() });
      setDuzenlenen(null);
      await yukle();
    } catch (e) {
      mesaj(errorMessage(e), "hata");
    }
  }

  const sil = (p: Passkey) =>
    confirmAction(`“${p.name}” silinsin mi?`, "Bu cihazla artık parolasız giriş yapılamaz. Parolanızla giriş açık kalır.", "Sil", async () => {
      try {
        await api.delete(`/me/passkeys/${p.id}`);
        mesaj("Passkey silindi.", "basari");
        await yukle();
        onDegisti?.();
      } catch (e) {
        mesaj(errorMessage(e), "hata");
      }
    });

  return (
    <Card style={{ gap: spacing.s }}>
      <Text style={st.baslik}>Passkey’ler</Text>
      <Text style={st.metin}>
        Parola yazmadan, parmak izi, yüz tanıma ya da cihaz PIN’iyle giriş. Yeni passkey eklemek için Donanex web sitesindeki
        Hesabım sayfasını kullanın.
      </Text>

      {hata ? (
        <>
          <Notice ton="kotu">{hata}</Notice>
          <Button baslik="Tekrar dene" tur="ikincil" kucuk onPress={yukle} />
        </>
      ) : !liste ? (
        <Text style={st.kucuk}>Yükleniyor…</Text>
      ) : liste.length === 0 ? (
        <Text style={st.kucuk}>Henüz passkey eklemediniz.</Text>
      ) : (
        liste.map((p) => (
          <View key={p.id} style={st.satir}>
            {duzenlenen === p.id ? (
              <View style={{ gap: spacing.s }}>
                <TextInput
                  value={yeniAd}
                  onChangeText={setYeniAd}
                  maxLength={60}
                  style={st.alan}
                  accessibilityLabel="Passkey adı"
                  autoFocus
                />
                <View style={{ flexDirection: "row", gap: spacing.s }}>
                  <Button baslik="Kaydet" kucuk disabled={!yeniAd.trim()} onPress={() => adKaydet(p)} />
                  <Button baslik="Vazgeç" tur="hayalet" kucuk onPress={() => setDuzenlenen(null)} />
                </View>
              </View>
            ) : (
              <>
                <Text style={st.ad}>{p.name}</Text>
                <Text style={st.kucuk}>
                  Eklendi {formatDate(p.createdAt, false)} · {p.lastUsedAt ? `Son kullanım ${formatDate(p.lastUsedAt)}` : "Henüz kullanılmadı"}
                  {p.backedUp ? " · Cihazlar arasında eşitleniyor" : ""}
                </Text>
                <View style={{ flexDirection: "row", gap: spacing.s }}>
                  <Button
                    baslik="Adlandır"
                    tur="hayalet"
                    kucuk
                    onPress={() => {
                      setDuzenlenen(p.id);
                      setYeniAd(p.name);
                    }}
                  />
                  <Button baslik="Sil" tur="hayalet" kucuk onPress={() => sil(p)} />
                </View>
              </>
            )}
          </View>
        ))
      )}
    </Card>
  );
}

const st = StyleSheet.create({
  baslik: { fontSize: 20, fontWeight: "700", letterSpacing: -0.4, color: colors.murekkep900 },
  metin: { fontSize: 14, color: colors.murekkep700, lineHeight: 20 },
  kucuk: { fontSize: 12, color: colors.murekkep500 },
  ad: { fontSize: 15, fontWeight: "600", color: colors.murekkep900 },
  satir: { borderWidth: 1, borderColor: colors.murekkep100, borderRadius: radius.m, padding: spacing.m, gap: 4 },
  alan: {
    borderWidth: 1,
    borderColor: colors.murekkep200,
    borderRadius: radius.s,
    padding: spacing.s,
    fontSize: 15,
    color: colors.murekkep900
  }
});
