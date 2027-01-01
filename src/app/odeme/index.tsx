import { errorMessage } from "@/lib/errors";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import * as Crypto from "expo-crypto";
import { api, ApiError } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { maxRedeemablePoints, type LoyaltyRule } from "@/features/orders/loyalty";
import { rememberPlacedOrder } from "@/features/orders/placed-order";
import { useSession } from "@/features/auth/session";
import { useCart } from "@/features/cart/cart";
import { useToast } from "@/components/toast";
import { Field, EmptyState, Button, Card, Notice, LoadError } from "@/components/ui";
import { spacing, radius, colors } from "@/theme";

interface Kupon {
  code: string;
  storeName: string;
  discount: { cents: number };
}

interface Adres {
  id: string;
  title?: string;
  fullName: string;
  phone: string;
  city: string;
  district: string;
  line: string;
  postalCode?: string | null;
}

/** Siparişi tamamla: iletişim + teslimat adresi. Tutar sunucuda hesaplanıyor. */
export default function Odeme() {
  const router = useRouter();
  const { kullanici } = useSession();
  const sepet = useCart();
  const mesaj = useToast();
  const [form, setForm] = useState({
    email: "",
    fullName: "",
    phone: "",
    city: "",
    district: "",
    line: "",
    postalCode: "",
    note: "",
  });
  const [adresler, setAdresler] = useState<Adres[]>([]);
  const [hata, setHata] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);
  // Bu sipariş denemesinin anahtarı: çift dokunma ya da ağ tekrarı ikinci sipariş açmaz.
  const [denemeAnahtari] = useState(() => Crypto.randomUUID());
  const [fiyatDegisti, setFiyatDegisti] = useState(false);
  // Mağaza kuponu: "Uygula" sunucuya sorar; asıl denetim sipariş anında.
  const [kuponGirdisi, setKuponGirdisi] = useState("");
  const [kupon, setKupon] = useState<Kupon | null>(null);
  const [kuponHata, setKuponHata] = useState("");
  const [kuponSoruluyor, setKuponSoruluyor] = useState(false);
  // Sadakat puanı: kupondan sonra uygulanır. Kartlı ödeme açıkken sunucu kabul etmez, alan hiç görünmez.
  const [puanKurali, setPuanKurali] = useState<LoyaltyRule | null>(null);
  const [puanGirdisi, setPuanGirdisi] = useState("");
  const kuponluTutar =
    Number(sepet.subtotal?.cents ?? 0) - Number(kupon?.discount.cents ?? 0);
  const azamiPuan = kullanici ? maxRedeemablePoints(puanKurali, kuponluTutar) : 0;
  const puan = Math.min(Number(puanGirdisi) || 0, azamiPuan);
  const puanIndirimi = puan * (puanKurali?.pointValueCents ?? 0);
  const odenecek = kuponluTutar - puanIndirimi;

  async function puanKuraliniOku() {
    const [odeme, kural] = await Promise.all([
      api.get<{ mode: string }>("/payments/methods"),
      api.get<LoyaltyRule>("/me/loyalty"),
    ]);
    setPuanKurali(odeme.mode === "iyzico" ? null : kural);
  }

  async function kuponUygula(kod = kuponGirdisi) {
    setKuponHata("");
    if (!kod.trim()) return;
    setKuponSoruluyor(true);
    try {
      const k = await api.get<Kupon>(
        `/cart/coupon?code=${encodeURIComponent(kod.trim())}`,
      );
      setKupon(k);
      setKuponGirdisi(k.code);
    } catch (e) {
      setKupon(null);
      setKuponHata(errorMessage(e));
    } finally {
      setKuponSoruluyor(false);
    }
  }

  const alan = (ad: keyof typeof form) => ({
    value: form[ad],
    onChangeText: (v: string) => setForm((f) => ({ ...f, [ad]: v })),
  });

  function adresKullan(a: Adres) {
    setForm((f) => ({
      ...f,
      fullName: a.fullName,
      phone: a.phone,
      city: a.city,
      district: a.district,
      line: a.line,
      postalCode: a.postalCode ?? "",
    }));
  }

  // Yalnızca hesap değişince doldurulur: profil yenilenince yazılanın üstüne yazılmasın.
  const kullaniciId = kullanici?.id;
  useEffect(() => {
    if (!kullanici) return;
    setForm((f) => ({
      ...f,
      email: kullanici.email,
      fullName: kullanici.fullName,
      phone: kullanici.phone ?? "",
    }));
    api
      .get<{ items: Adres[] }>("/me/addresses")
      .then((r) => {
        setAdresler(r.items ?? []);
        if (r.items?.length) adresKullan(r.items[0]);
      })
      .catch(() => {});
    // Okunamazsa puan alanı gizli kalır; sipariş puansız verilebilir.
    puanKuraliniOku().catch(() => setPuanKurali(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kullaniciId]);

  async function gonder() {
    setHata("");
    setGonderiliyor(true);
    try {
      const sonuc = await api<{
        orderId: string;
        orderNumber: string;
        trackingCode?: string | null;
      }>("/orders", {
        method: "POST",
        basliklar: { "Idempotency-Key": denemeAnahtari },
        body: {
          // Ekranda gösterilen toplam: sunucuda farklıysa sipariş açılmaz, yeni toplam gösterilir.
          expectedTotalCents: sepet.subtotal ? odenecek : null,
          couponCode: kupon?.code ?? null,
          loyaltyPoints: puan || undefined,
          contact: {
            email: form.email.trim(),
            fullName: form.fullName.trim(),
            phone: form.phone.trim(),
          },
          shippingAddress: {
            fullName: form.fullName.trim(),
            phone: form.phone.trim(),
            city: form.city.trim(),
            district: form.district.trim(),
            line: form.line.trim(),
            postalCode: form.postalCode.trim() || null,
          },
          note: form.note.trim() || null,
        },
      });
      rememberPlacedOrder({
        orderId: sonuc.orderId,
        orderNumber: sonuc.orderNumber,
        trackingCode: sonuc.trackingCode ?? null,
      });
      sepet.sifirla();
      router.replace(`/odeme/${sonuc.orderId}`);
    } catch (e) {
      if (e instanceof ApiError && e.ayrinti?.reason === "price_changed") {
        await sepet.yukle().catch(() => {});
        if (kupon) await kuponUygula(kupon.code);
        setFiyatDegisti(true);
        setHata("");
        mesaj(
          "Fiyatlar değişti. Yeni toplamı kontrol edip yeniden onaylayın.",
          "hata",
        );
        return;
      }
      if (e instanceof ApiError && e.ayrinti?.reason === "coupon_invalid") {
        // Kupon artık geçmiyor: kaldırılır, indirimsiz toplam görünür.
        setKupon(null);
        setKuponHata(errorMessage(e));
        mesaj(errorMessage(e), "hata");
        return;
      }
      if (puan) {
        // Bakiye başka yerde harcanmış ya da kartlı ödeme açılmış olabilir: güncel kural okunur.
        await puanKuraliniOku().catch(() => setPuanKurali(null));
      }
      setHata(errorMessage(e));
      mesaj(errorMessage(e), "hata");
    } finally {
      setGonderiliyor(false);
    }
  }

  // Okunamayan sepet boş sayılmaz.
  if (sepet.yuklendi && sepet.hata && !sepet.items.length)
    return <LoadError baslik="Sepet yüklenemedi" mesaj={sepet.hata} onTekrar={() => void sepet.yukle()} />;

  if (sepet.yuklendi && !sepet.items.length)
    return (
      <EmptyState
        ikon="cart-outline"
        baslik="Sepetiniz boş"
        aciklama="Sipariş verebilmek için önce sepetinize ürün ekleyin."
      >
        <Button
          baslik="Ürünlere git"
          onPress={() => router.replace("/urunler")}
        />
      </EmptyState>
    );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{
          padding: spacing.l,
          gap: spacing.l,
          paddingBottom: spacing.xxl,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {hata ? <Notice ton="kotu">{hata}</Notice> : null}

        <Card style={{ gap: spacing.m }}>
          <Text style={st.baslik}>İletişim</Text>
          <Field
            etiket="E-posta"
            {...alan("email")}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            editable={!kullanici}
          />
          <Field etiket="Ad soyad" {...alan("fullName")} autoComplete="name" />
          <Field
            etiket="Telefon"
            {...alan("phone")}
            keyboardType="phone-pad"
            autoComplete="tel"
            placeholder="05xx xxx xx xx"
          />
        </Card>

        <Card style={{ gap: spacing.m }}>
          <Text style={st.baslik}>Teslimat adresi</Text>
          {adresler.length ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {adresler.map((a) => (
                <Pressable
                  key={a.id}
                  style={st.adresCip}
                  onPress={() => adresKullan(a)}
                  accessibilityRole="button"
                >
                  <Text style={st.adresCipYazi}>
                    {a.title || `${a.district} / ${a.city}`}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
          <View style={{ flexDirection: "row", gap: spacing.m }}>
            <View style={{ flex: 1 }}>
              <Field etiket="İl" {...alan("city")} />
            </View>
            <View style={{ flex: 1 }}>
              <Field etiket="İlçe" {...alan("district")} />
            </View>
          </View>
          <Field
            etiket="Adres"
            {...alan("line")}
            multiline
            placeholder="Mahalle, sokak, bina ve daire"
            autoComplete="street-address"
          />
          <Field
            etiket="Posta kodu (isteğe bağlı)"
            {...alan("postalCode")}
            keyboardType="number-pad"
            maxLength={5}
          />
          <Field
            etiket="Sipariş notu (isteğe bağlı)"
            {...alan("note")}
            multiline
            maxLength={500}
          />
        </Card>

        <Card style={{ gap: spacing.m }}>
          <Text style={st.baslik}>Kupon</Text>
          {kupon ? (
            <View style={st.kupon}>
              <View style={{ flex: 1 }}>
                <Text style={st.kuponKod}>{kupon.code} uygulandı</Text>
                <Text style={st.kuponAlt}>
                  {kupon.storeName} ürünlerinde · −{formatMoney(kupon.discount)}
                </Text>
              </View>
              <Button
                baslik="Kaldır"
                tur="hayalet"
                kucuk
                onPress={() => {
                  setKupon(null);
                  setKuponGirdisi("");
                }}
              />
            </View>
          ) : (
            <View
              style={{
                flexDirection: "row",
                gap: spacing.s,
                alignItems: "flex-end",
              }}
            >
              <View style={{ flex: 1 }}>
                <Field
                  etiket="Kupon kodu"
                  value={kuponGirdisi}
                  onChangeText={setKuponGirdisi}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={30}
                  onSubmitEditing={() => kuponUygula()}
                />
              </View>
              <Button
                baslik="Uygula"
                tur="ikincil"
                yukleniyor={kuponSoruluyor}
                disabled={!kuponGirdisi.trim()}
                onPress={() => kuponUygula()}
              />
            </View>
          )}
          {kuponHata ? <Text style={st.kuponHata}>{kuponHata}</Text> : null}
        </Card>

        {azamiPuan > 0 ? (
          <Card style={{ gap: spacing.m }}>
            <Text style={st.baslik}>Puan</Text>
            <View style={{ flexDirection: "row", gap: spacing.s, alignItems: "flex-end" }}>
              <View style={{ flex: 1 }}>
                <Field
                  etiket="Kullanılacak puan"
                  value={puanGirdisi}
                  onChangeText={(v) => setPuanGirdisi(v.replace(/\D/g, ""))}
                  keyboardType="number-pad"
                  maxLength={9}
                />
              </View>
              <Button baslik="En çok" tur="ikincil" onPress={() => setPuanGirdisi(String(azamiPuan))} />
            </View>
            <Text style={st.kuponAlt}>
              Bakiyeniz {puanKurali?.balance} puan; bu siparişte en çok {azamiPuan} puan kullanabilirsiniz.
            </Text>
          </Card>
        ) : null}

        <Card style={{ gap: spacing.s }}>
          <View style={st.satir}>
            <Text style={st.etiket}>{sepet.itemCount} ürün</Text>
            <Text style={st.deger}>{formatMoney(sepet.subtotal)}</Text>
          </View>
          {kupon ? (
            <View style={st.satir}>
              <Text style={st.etiket}>Kupon indirimi</Text>
              <Text style={[st.deger, { color: colors.yesil }]}>
                −{formatMoney(kupon.discount)}
              </Text>
            </View>
          ) : null}
          {puan ? (
            <View style={st.satir}>
              <Text style={st.etiket}>Puan indirimi ({puan} puan)</Text>
              <Text style={[st.deger, { color: colors.yesil }]}>−{formatMoney(puanIndirimi)}</Text>
            </View>
          ) : null}
          <View style={st.satir}>
            <Text style={st.etiket}>Kargo</Text>
            <Text style={[st.deger, { color: colors.yesil }]}>Ücretsiz</Text>
          </View>
          <View
            style={[
              st.satir,
              {
                borderTopWidth: 1,
                borderTopColor: colors.murekkep100,
                paddingTop: spacing.s,
              },
            ]}
          >
            <Text
              style={[
                st.etiket,
                { fontWeight: "600", color: colors.murekkep900 },
              ]}
            >
              Toplam
            </Text>
            <Text style={st.toplam}>{formatMoney(odenecek)}</Text>
          </View>
          {fiyatDegisti ? (
            <Notice>
              Siz bu sayfadayken bazı ürünlerin fiyatı değişti; toplam
              güncellendi. Kontrol edip yeniden onaylayın.
            </Notice>
          ) : null}
          <Button
            baslik="Siparişi onayla"
            ikon="checkmark-circle-outline"
            yukleniyor={gonderiliyor}
            disabled={!sepet.canCheckout}
            onPress={gonder}
          />
          <Text style={st.not}>
            Tutar sunucuda hesaplanır; sepetteki fiyatlar güncel üründen okunur.
          </Text>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  baslik: { fontSize: 20, fontWeight: "700", letterSpacing: -0.4, color: colors.murekkep900 },
  adresCip: {
    borderWidth: 1,
    borderColor: colors.marka200,
    backgroundColor: colors.marka50,
    borderRadius: radius.tam,
    paddingHorizontal: spacing.l,
    minHeight: 44,
    justifyContent: "center",
  },
  adresCipYazi: { color: colors.marka700, fontWeight: "600", fontSize: 13 },
  satir: { flexDirection: "row", justifyContent: "space-between" },
  etiket: { color: colors.murekkep600, fontSize: 14 },
  deger: { color: colors.murekkep900, fontSize: 14, fontWeight: "600" },
  toplam: { fontSize: 18, fontWeight: "600", color: colors.murekkep900 },
  not: { fontSize: 12, color: colors.murekkep500, textAlign: "center" },
  kupon: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.s,
    backgroundColor: colors.yesilAcik,
    borderRadius: radius.m,
    padding: spacing.m,
  },
  kuponKod: { fontWeight: "600", color: colors.yesil, fontSize: 14 },
  kuponAlt: { color: colors.murekkep600, fontSize: 12, marginTop: 2 },
  kuponHata: { color: colors.kirmizi, fontSize: 13 },
});
