import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import {
  WARRANTY_STATUS,
  WARRANTY_OUTCOME,
  canOpenWarranty,
  type WarrantyClaim,
  RETURN_STATUS,
  RETURN_REASON,
  PACKAGE_STATUS,
  ORDER_STATUS,
  canOpenReturn,
  formatMoney,
  formatDate,
  type ReturnRequest,
  type Money,
} from "@/lib/format";
import { imageSource } from "@/lib/server";
import { Button, Card, Badge } from "@/components/ui";
import { CopyableValue } from "@/components/copyable-value";
import { spacing, radius, colors } from "@/theme";

export interface Order {
  id: string;
  orderNumber: string;
  status: string;
  placedAt: string;
  total: Money;
  /** Kupon ve puan indirimi; `total` bunları zaten düşmüş. */
  discount?: Money;
  loyaltyDiscount?: Money;
  loyaltyPointsUsed?: number;
  note?: string | null;
  /** Yalnızca hesaptaki siparişte; eski siparişlerde null, misafir takibinde yok. */
  trackingCode?: string | null;
  shippingAddress?: {
    fullName: string;
    phone: string;
    city: string;
    district: string;
    line: string;
    postalCode?: string | null;
  };
  packages: {
    id: string;
    storeName: string;
    status: string;
    subtotal: Money;
    discount?: Money;
    couponCode?: string | null;
    carrier?: string | null;
    trackingNumber?: string | null;
    trackingUrl?: string | null;
    items: {
      productId: string;
      name: string;
      variantLabel?: string | null;
      imageUrl?: string | null;
      quantity: number;
      unitPrice: Money;
      lineTotal: Money;
      /** Kalemin tamamına düşen kupon indirimi. */
      discount?: Money;
    }[];
    /** Yalnızca hesaptaki siparişte (misafir takibinde yok). */
    returnableUntil?: string | null;
    refunded?: Money;
    returns?: ReturnRequest[];
    warrantyUntil?: string | null;
    warrantyClaims?: WarrantyClaim[];
  }[];
}

export type OrderPackage = Order["packages"][number];

/** Yalnızca http/https bağlantı açılır (kargo takip adresi satıcıdan geliyor). */
const guvenliAdres = (a?: string | null) =>
  a && /^https?:\/\//i.test(a) ? a : null;

/**
 * Sipariş detayı: hesaptaki siparişlerde ve misafir takibinde aynı görünüm.
 * `onIade` verilirse (hesaptaki sipariş) teslim edilen pakette iade düğmesi çıkar.
 */
export function OrderDetail({
  siparis,
  onIade,
  onGaranti,
}: {
  siparis: Order;
  onIade?: (paket: OrderPackage) => void;
  onGaranti?: (paket: OrderPackage) => void;
}) {
  const durum = ORDER_STATUS[siparis.status];
  return (
    <View style={{ gap: spacing.m }}>
      <Card style={{ gap: 6 }}>
        <View style={st.ust}>
          <Text style={st.numara}>{siparis.orderNumber}</Text>
          <Badge
            etiket={durum?.etiket ?? siparis.status}
            ton={durum?.ton ?? "bilgi"}
          />
        </View>
        <Text style={st.kucuk}>{formatDate(siparis.placedAt)}</Text>
        <Text style={st.toplam}>{formatMoney(siparis.total)}</Text>
        {siparis.discount?.cents ? <Text style={st.indirim}>Kupon indirimi −{formatMoney(siparis.discount)}</Text> : null}
        {siparis.loyaltyDiscount?.cents ? (
          <Text style={st.indirim}>
            Puan indirimi −{formatMoney(siparis.loyaltyDiscount)} ({siparis.loyaltyPointsUsed} puan)
          </Text>
        ) : null}
      </Card>

      {siparis.packages.map((paket) => {
        const pd = PACKAGE_STATUS[paket.status];
        const takip = guvenliAdres(paket.trackingUrl);
        return (
          <Card key={paket.id} style={{ gap: spacing.s }}>
            <View style={st.ust}>
              <Text style={st.magaza}>{paket.storeName}</Text>
              <Badge
                etiket={pd?.etiket ?? paket.status}
                ton={pd?.ton ?? "bilgi"}
              />
            </View>
            {paket.items.map((k) => (
              <View key={k.productId} style={st.kalem}>
                <View style={st.gorsel}>
                  {k.imageUrl ? (
                    <Image
                      source={imageSource(k.imageUrl)}
                      style={{ flex: 1 }}
                      contentFit="contain"
                    />
                  ) : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={st.ad} numberOfLines={2}>
                    {k.name}
                  </Text>
                  {k.variantLabel ? (
                    <Text style={st.kucuk}>{k.variantLabel}</Text>
                  ) : null}
                  <Text style={st.kucuk}>
                    {k.quantity} × {formatMoney(k.unitPrice)}
                  </Text>
                </View>
                <Text style={st.tutar}>{formatMoney(k.lineTotal)}</Text>
              </View>
            ))}
            {paket.discount?.cents ? (
              <Text style={st.indirim}>
                Kupon {paket.couponCode} · −{formatMoney(paket.discount)}
              </Text>
            ) : null}
            {paket.carrier || paket.trackingNumber ? (
              <Pressable
                disabled={!takip}
                onPress={() => takip && Linking.openURL(takip)}
                style={st.kargo}
                accessibilityRole={takip ? "link" : undefined}
              >
                <Text style={st.kargoYazi}>
                  {paket.carrier ?? "Kargo"} ·{" "}
                  {paket.trackingNumber ?? "takip no yok"}
                  {takip ? "  Takip et →" : ""}
                </Text>
              </Pressable>
            ) : null}

            {onIade && paket.returnableUntil ? (
              <Text style={st.kucuk}>
                Son iade tarihi: {formatDate(paket.returnableUntil, false)}
              </Text>
            ) : null}
            {(paket.returns ?? []).map((r) => {
              const id = RETURN_STATUS[r.status];
              return (
                <View key={r.id} style={st.iade}>
                  <View style={st.ust}>
                    <Text style={st.iadeNo}>{r.reference}</Text>
                    <Badge
                      etiket={id?.etiket ?? r.status}
                      ton={id?.ton ?? "bilgi"}
                    />
                  </View>
                  <Text style={st.kucuk}>
                    {RETURN_REASON[r.reason] ?? r.reason} ·{" "}
                    {formatDate(r.createdAt, false)}
                  </Text>
                  <Text style={st.adres}>
                    {r.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}
                  </Text>
                  {r.storeNote ? (
                    <Text style={st.adres}>Mağazanın notu: {r.storeNote}</Text>
                  ) : null}
                  {r.status === "approved" ? (
                    <Text style={st.kucuk}>
                      Ürünü faturasıyla, orijinal kutusunda mağazaya gönderin;
                      ulaşınca para iadesi yapılır.
                    </Text>
                  ) : null}
                  {r.refund ? (
                    <Text style={st.iadeTutar}>
                      {formatMoney(r.refund)} iade edildi
                    </Text>
                  ) : null}
                </View>
              );
            })}
            {onIade && canOpenReturn(paket) ? (
              <Button
                baslik="İade talebi oluştur"
                tur="ikincil"
                kucuk
                ikon="return-down-back-outline"
                onPress={() => onIade(paket)}
              />
            ) : null}

            {(paket.warrantyClaims ?? []).map((w) => {
              const gd = WARRANTY_STATUS[w.status];
              return (
                <View key={w.id} style={st.iade}>
                  <View style={st.ust}>
                    <Text style={st.iadeNo}>Garanti {w.reference}</Text>
                    <Badge
                      etiket={gd?.etiket ?? w.status}
                      ton={gd?.ton ?? "bilgi"}
                    />
                  </View>
                  <Text style={st.adres}>
                    {w.quantity} × {w.productName}
                  </Text>
                  <Text style={st.kucuk}>{w.description}</Text>
                  {w.storeNote ? (
                    <Text style={st.adres}>Mağazanın notu: {w.storeNote}</Text>
                  ) : null}
                  {w.status === "approved" ? (
                    <Text style={st.kucuk}>
                      Ürünü faturasıyla birlikte mağazaya gönderin.
                    </Text>
                  ) : null}
                  {w.resolution ? (
                    <Text style={st.iadeTutar}>
                      {WARRANTY_OUTCOME[w.resolution]}
                      {w.refund ? ` · ${formatMoney(w.refund)}` : ""}
                    </Text>
                  ) : null}
                </View>
              );
            })}
            {onGaranti && paket.warrantyUntil ? (
              <Text style={st.kucuk}>
                Garanti bitişi: {formatDate(paket.warrantyUntil, false)}
              </Text>
            ) : null}
            {onGaranti && canOpenWarranty(paket) ? (
              <Button
                baslik="Arıza bildir (garanti)"
                tur="hayalet"
                kucuk
                ikon="construct-outline"
                onPress={() => onGaranti(paket)}
              />
            ) : null}
          </Card>
        );
      })}

      {siparis.shippingAddress ? (
        <Card style={{ gap: 4 }}>
          <Text style={st.magaza}>Teslimat adresi</Text>
          <Text style={st.adres}>{siparis.shippingAddress.fullName}</Text>
          <Text style={st.adres}>{siparis.shippingAddress.line}</Text>
          <Text style={st.adres}>
            {siparis.shippingAddress.district} / {siparis.shippingAddress.city}{" "}
            {siparis.shippingAddress.postalCode ?? ""}
          </Text>
          <Text style={st.kucuk}>{siparis.shippingAddress.phone}</Text>
        </Card>
      ) : null}

      {siparis.trackingCode ? (
        <Card style={{ gap: 6 }}>
          <CopyableValue
            etiket="Sipariş takip kodu"
            deger={siparis.trackingCode}
          />
          <Text style={st.kucuk}>
            Sipariş takip ekranında sipariş numaranızla birlikte kullanılır.
          </Text>
        </Card>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  ust: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  numara: { fontSize: 17, fontWeight: "600", color: colors.murekkep900 },
  toplam: {
    fontSize: 20,
    fontWeight: "600",
    color: colors.marka700,
    marginTop: 4,
  },
  magaza: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.murekkep900,
    flexShrink: 1,
  },
  kalem: { flexDirection: "row", alignItems: "center", gap: spacing.m },
  gorsel: {
    width: 52,
    height: 52,
    borderRadius: radius.s,
    backgroundColor: colors.beyaz,
    borderWidth: 1,
    borderColor: colors.murekkep100,
    padding: 3,
  },
  ad: { fontSize: 13, fontWeight: "600", color: colors.murekkep800 },
  tutar: { fontSize: 14, fontWeight: "700", color: colors.murekkep900 },
  kucuk: { fontSize: 12, color: colors.murekkep500 },
  indirim: { fontSize: 13, color: colors.yesil },
  kargo: {
    backgroundColor: colors.marka50,
    borderRadius: radius.s,
    padding: spacing.s,
  },
  kargoYazi: { color: colors.marka700, fontSize: 13, fontWeight: "600" },
  adres: { fontSize: 14, color: colors.murekkep700 },
  iade: {
    borderWidth: 1,
    borderColor: colors.murekkep100,
    borderRadius: radius.s,
    padding: spacing.s,
    gap: 4,
  },
  iadeNo: { fontSize: 13, fontWeight: "600", color: colors.murekkep900 },
  iadeTutar: { fontSize: 13, fontWeight: "700", color: colors.yesil },
});
