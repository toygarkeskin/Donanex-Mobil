import { errorMessage } from "@/lib/errors";
import { useState } from "react";
import { ScrollView, Text } from "react-native";
import { api } from "@/lib/api";
import { Field, Button, Card, Notice } from "@/components/ui";
import { OrderDetail, type Order } from "@/features/orders/order-detail";
import { spacing, colors } from "@/theme";

/** Kod küçük harfli onaltılıktır; kopyalarken gelen boşluk ve büyük harf sorgusu bozmasın (web ile aynı). */
const kodTemizle = (k: string) => k.replace(/\s+/g, "").toLowerCase();

/** Üye olmadan verilen siparişi sipariş numarası + takip koduyla sorgular. */
export default function SiparisTakip() {
  const [numara, setNumara] = useState("");
  const [kod, setKod] = useState("");
  const [siparis, setSiparis] = useState<Order | null>(null);
  const [hata, setHata] = useState("");
  const [araniyor, setAraniyor] = useState(false);

  async function sorgula() {
    setHata("");
    setSiparis(null);
    setAraniyor(true);
    try {
      setSiparis(await api.post<Order>("/orders/track", { orderNumber: numara.trim().toUpperCase(), trackingCode: kodTemizle(kod) }));
    } catch (e) {
      setHata(errorMessage(e));
    } finally {
      setAraniyor(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.l, gap: spacing.l }} keyboardShouldPersistTaps="handled">
      <Card style={{ gap: spacing.m }}>
        <Text style={{ fontSize: 14, color: colors.murekkep600, lineHeight: 20 }}>
          Sipariş numarası ve sipariş verirken gösterilen takip koduyla siparişinizin durumunu görün.
        </Text>
        {hata ? <Notice ton="kotu">{hata}</Notice> : null}
        <Field etiket="Sipariş numarası" value={numara} onChangeText={setNumara} autoCapitalize="characters" placeholder="PZ-2026-000123" />
        <Field etiket="Takip kodu" value={kod} onChangeText={setKod} autoCapitalize="none" autoCorrect={false} />
        <Button baslik="Sorgula" yukleniyor={araniyor} disabled={!numara || !kod} onPress={sorgula} />
      </Card>
      {siparis ? <OrderDetail siparis={siparis} /> : null}
    </ScrollView>
  );
}
