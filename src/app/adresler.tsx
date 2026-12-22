import { confirmAction } from "@/lib/confirm";
import { errorMessage } from "@/lib/errors";
import { useCallback, useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { Redirect } from "expo-router";
import { api } from "@/lib/api";
import { useSession } from "@/features/auth/session";
import { useToast } from "@/components/toast";
import { Field, EmptyState, Button, Card, Loading, LoadError } from "@/components/ui";
import { spacing, colors } from "@/theme";

interface Adres {
  id: string;
  title?: string | null;
  fullName: string;
  phone: string;
  city: string;
  district: string;
  line: string;
  postalCode?: string | null;
}

type Form = Omit<Adres, "id">;
const BOS: Form = { title: "", fullName: "", phone: "", city: "", district: "", line: "", postalCode: "" };

/** Kayıtlı adresler: ekle, düzenle, sil (web'deki Hesabım > Adreslerim). Ödemede hazır gelir. */
export default function Adresler() {
  const { kullanici, hazir } = useSession();
  const mesaj = useToast();
  const [liste, setListe] = useState<Adres[] | null>(null);
  const [hata, setHata] = useState("");
  const [duzenlenen, setDuzenlenen] = useState<string | "yeni" | null>(null);
  const [form, setForm] = useState<Form>(BOS);
  const [kaydediliyor, setKaydediliyor] = useState(false);

  const yukle = useCallback(async () => {
    setHata("");
    try {
      setListe((await api.get<{ items: Adres[] }>("/me/addresses")).items);
    } catch (e) {
      setHata(errorMessage(e));
      mesaj(errorMessage(e), "hata");
    }
  }, [mesaj]);

  useEffect(() => {
    if (kullanici) void yukle();
  }, [kullanici, yukle]);

  if (hazir && !kullanici) return <Redirect href="/giris" />;
  // "Adresiniz yok" yalnızca sunucu boş liste döndürünce söylenir.
  if (!liste)
    return hata ? <LoadError baslik="Adresler yüklenemedi" mesaj={hata} onTekrar={() => void yukle()} /> : <Loading />;

  const alan = (ad: keyof Form) => (deger: string) => setForm((f) => ({ ...f, [ad]: deger }));

  function ac(adres?: Adres) {
    setForm(adres ? { ...adres, title: adres.title ?? "", postalCode: adres.postalCode ?? "" } : BOS);
    setDuzenlenen(adres ? adres.id : "yeni");
  }

  async function kaydet() {
    setKaydediliyor(true);
    try {
      const govde = { ...form, postalCode: form.postalCode || null };
      if (duzenlenen === "yeni") await api.post("/me/addresses", govde);
      else await api.put(`/me/addresses/${duzenlenen}`, govde);
      mesaj("Adresiniz kaydedildi.", "basari");
      setDuzenlenen(null);
      await yukle();
    } catch (e) {
      mesaj(errorMessage(e), "hata");
    } finally {
      setKaydediliyor(false);
    }
  }

  function sil(adres: Adres) {
    const yap = async () => {
      try {
        await api.delete(`/me/addresses/${adres.id}`);
        mesaj("Adres silindi.", "bilgi");
        await yukle();
      } catch (e) {
        mesaj(errorMessage(e), "hata");
      }
    };
    confirmAction("Adres silinsin mi?", adres.title || adres.line, "Sil", () => void yap());
  }

  if (duzenlenen) {
    const tamam = form.fullName.trim() && form.phone.trim() && form.city.trim() && form.district.trim() && form.line.trim();
    return (
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ padding: spacing.l, gap: spacing.m }} keyboardShouldPersistTaps="handled">
          <Text style={st.baslik}>{duzenlenen === "yeni" ? "Yeni adres" : "Adresi düzenle"}</Text>
          <Field etiket="Adres başlığı" ipucu="Örn. Ev, İş" value={form.title ?? ""} onChangeText={alan("title")} maxLength={60} />
          <Field etiket="Ad Soyad *" value={form.fullName} onChangeText={alan("fullName")} autoComplete="name" maxLength={150} />
          <Field etiket="Telefon *" value={form.phone} onChangeText={alan("phone")} keyboardType="phone-pad" autoComplete="tel" maxLength={30} />
          <View style={{ flexDirection: "row", gap: spacing.m }}>
            <View style={{ flex: 1 }}>
              <Field etiket="İl *" value={form.city} onChangeText={alan("city")} maxLength={80} />
            </View>
            <View style={{ flex: 1 }}>
              <Field etiket="İlçe *" value={form.district} onChangeText={alan("district")} maxLength={80} />
            </View>
          </View>
          <Field etiket="Posta kodu" value={form.postalCode ?? ""} onChangeText={alan("postalCode")} keyboardType="number-pad" maxLength={10} />
          <Field etiket="Açık adres *" value={form.line} onChangeText={alan("line")} multiline maxLength={500} />
          <Button baslik="Kaydet" yukleniyor={kaydediliyor} disabled={!tamam} onPress={kaydet} />
          <Button baslik="Vazgeç" tur="ikincil" onPress={() => setDuzenlenen(null)} />
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.l, gap: spacing.m }}>
      <Button baslik="Yeni adres" ikon="add" onPress={() => ac()} />
      {liste.length === 0 ? (
        <EmptyState ikon="location-outline" baslik="Kayıtlı adresiniz yok" aciklama="Eklediğiniz adresler ödeme adımında hazır gelir." />
      ) : (
        liste.map((a) => (
          <Card key={a.id} style={{ gap: 4 }}>
            {a.title ? <Text style={st.adresBaslik}>{a.title}</Text> : null}
            <Text style={st.satir}>
              {a.fullName} · {a.phone}
            </Text>
            <Text style={st.satir}>{a.line}</Text>
            <Text style={st.satir}>
              {a.district} / {a.city}
              {a.postalCode ? ` · ${a.postalCode}` : ""}
            </Text>
            <View style={{ flexDirection: "row", gap: spacing.s, marginTop: spacing.s }}>
              <Button baslik="Düzenle" tur="ikincil" kucuk onPress={() => ac(a)} style={{ flex: 1 }} />
              <Button baslik="Sil" tur="hayalet" kucuk onPress={() => sil(a)} style={{ flex: 1 }} />
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  baslik: { fontSize: 28, fontWeight: "700", letterSpacing: -0.8, color: colors.murekkep900 },
  adresBaslik: { fontSize: 15, fontWeight: "600", color: colors.murekkep900 },
  satir: { fontSize: 14, color: colors.murekkep700, lineHeight: 20 }
});
