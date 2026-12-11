import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import {
  GARANTI_DURUMU,
  GARANTI_SONUCU,
  garantiAcilabilir,
  type GarantiTalebi,
  IADE_DURUMU,
  IADE_SEBEBI,
  PAKET_DURUMU,
  SIPARIS_DURUMU,
  iadeAcilabilir,
  para,
  tarih,
  type IadeTalebi,
  type Para,
} from "@/lib/bicim";
import { resim } from "@/lib/sunucu";
import { Buton, Kart, Rozet } from "./Ui";
import { KopyaliDeger } from "./KopyaliDeger";
import { bosluk, kose, renk } from "@/tema";

export interface Siparis {
  id: string;
  orderNumber: string;
  status: string;
  placedAt: string;
  total: Para;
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
    subtotal: Para;
    carrier?: string | null;
    trackingNumber?: string | null;
    trackingUrl?: string | null;
    items: {
      productId: string;
      name: string;
      variantLabel?: string | null;
      imageUrl?: string | null;
      quantity: number;
      unitPrice: Para;
      lineTotal: Para;
    }[];
    /** Yalnızca hesaptaki siparişte (misafir takibinde yok). */
    returnableUntil?: string | null;
    refunded?: Para;
    returns?: IadeTalebi[];
    warrantyUntil?: string | null;
    warrantyClaims?: GarantiTalebi[];
  }[];
}

export type Paket = Siparis["packages"][number];

/** Yalnızca http/https bağlantı açılır (kargo takip adresi satıcıdan geliyor). */
const guvenliAdres = (a?: string | null) =>
  a && /^https?:\/\//i.test(a) ? a : null;

/**
 * Sipariş detayı: hesaptaki siparişlerde ve misafir takibinde aynı görünüm.
 * `onIade` verilirse (hesaptaki sipariş) teslim edilen pakette iade düğmesi çıkar.
 */
export function SiparisDetay({
  siparis,
  onIade,
  onGaranti,
}: {
  siparis: Siparis;
  onIade?: (paket: Paket) => void;
  onGaranti?: (paket: Paket) => void;
}) {
  const durum = SIPARIS_DURUMU[siparis.status];
  return (
    <View style={{ gap: bosluk.m }}>
      <Kart style={{ gap: 6 }}>
        <View style={st.ust}>
          <Text style={st.numara}>{siparis.orderNumber}</Text>
          <Rozet
            etiket={durum?.etiket ?? siparis.status}
            ton={durum?.ton ?? "bilgi"}
          />
        </View>
        <Text style={st.kucuk}>{tarih(siparis.placedAt)}</Text>
        <Text style={st.toplam}>{para(siparis.total)}</Text>
      </Kart>

      {siparis.packages.map((paket) => {
        const pd = PAKET_DURUMU[paket.status];
        const takip = guvenliAdres(paket.trackingUrl);
        return (
          <Kart key={paket.id} style={{ gap: bosluk.s }}>
            <View style={st.ust}>
              <Text style={st.magaza}>{paket.storeName}</Text>
              <Rozet
                etiket={pd?.etiket ?? paket.status}
                ton={pd?.ton ?? "bilgi"}
              />
            </View>
            {paket.items.map((k) => (
              <View key={k.productId} style={st.kalem}>
                <View style={st.gorsel}>
                  {k.imageUrl ? (
                    <Image
                      source={resim(k.imageUrl)}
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
                    {k.quantity} × {para(k.unitPrice)}
                  </Text>
                </View>
                <Text style={st.tutar}>{para(k.lineTotal)}</Text>
              </View>
            ))}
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
                Son iade tarihi: {tarih(paket.returnableUntil, false)}
              </Text>
            ) : null}
            {(paket.returns ?? []).map((r) => {
              const id = IADE_DURUMU[r.status];
              return (
                <View key={r.id} style={st.iade}>
                  <View style={st.ust}>
                    <Text style={st.iadeNo}>{r.reference}</Text>
                    <Rozet
                      etiket={id?.etiket ?? r.status}
                      ton={id?.ton ?? "bilgi"}
                    />
                  </View>
                  <Text style={st.kucuk}>
                    {IADE_SEBEBI[r.reason] ?? r.reason} ·{" "}
                    {tarih(r.createdAt, false)}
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
                      {para(r.refund)} iade edildi
                    </Text>
                  ) : null}
                </View>
              );
            })}
            {onIade && iadeAcilabilir(paket) ? (
              <Buton
                baslik="İade talebi oluştur"
                tur="ikincil"
                kucuk
                ikon="return-down-back-outline"
                onPress={() => onIade(paket)}
              />
            ) : null}

            {(paket.warrantyClaims ?? []).map((w) => {
              const gd = GARANTI_DURUMU[w.status];
              return (
                <View key={w.id} style={st.iade}>
                  <View style={st.ust}>
                    <Text style={st.iadeNo}>Garanti {w.reference}</Text>
                    <Rozet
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
                      {GARANTI_SONUCU[w.resolution]}
                      {w.refund ? ` · ${para(w.refund)}` : ""}
                    </Text>
                  ) : null}
                </View>
              );
            })}
            {onGaranti && paket.warrantyUntil ? (
              <Text style={st.kucuk}>
                Garanti bitişi: {tarih(paket.warrantyUntil, false)}
              </Text>
            ) : null}
            {onGaranti && garantiAcilabilir(paket) ? (
              <Buton
                baslik="Arıza bildir (garanti)"
                tur="hayalet"
                kucuk
                ikon="construct-outline"
                onPress={() => onGaranti(paket)}
              />
            ) : null}
          </Kart>
        );
      })}

      {siparis.shippingAddress ? (
        <Kart style={{ gap: 4 }}>
          <Text style={st.magaza}>Teslimat adresi</Text>
          <Text style={st.adres}>{siparis.shippingAddress.fullName}</Text>
          <Text style={st.adres}>{siparis.shippingAddress.line}</Text>
          <Text style={st.adres}>
            {siparis.shippingAddress.district} / {siparis.shippingAddress.city}{" "}
            {siparis.shippingAddress.postalCode ?? ""}
          </Text>
          <Text style={st.kucuk}>{siparis.shippingAddress.phone}</Text>
        </Kart>
      ) : null}

      {siparis.trackingCode ? (
        <Kart style={{ gap: 6 }}>
          <KopyaliDeger
            etiket="Sipariş takip kodu"
            deger={siparis.trackingCode}
          />
          <Text style={st.kucuk}>
            Sipariş takip ekranında sipariş numaranızla birlikte kullanılır.
          </Text>
        </Kart>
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
  numara: { fontSize: 17, fontWeight: "600", color: renk.murekkep900 },
  toplam: {
    fontSize: 20,
    fontWeight: "600",
    color: renk.marka700,
    marginTop: 4,
  },
  magaza: {
    fontSize: 15,
    fontWeight: "700",
    color: renk.murekkep900,
    flexShrink: 1,
  },
  kalem: { flexDirection: "row", alignItems: "center", gap: bosluk.m },
  gorsel: {
    width: 52,
    height: 52,
    borderRadius: kose.s,
    backgroundColor: renk.beyaz,
    borderWidth: 1,
    borderColor: renk.murekkep100,
    padding: 3,
  },
  ad: { fontSize: 13, fontWeight: "600", color: renk.murekkep800 },
  tutar: { fontSize: 14, fontWeight: "700", color: renk.murekkep900 },
  kucuk: { fontSize: 12, color: renk.murekkep500 },
  kargo: {
    backgroundColor: renk.marka50,
    borderRadius: kose.s,
    padding: bosluk.s,
  },
  kargoYazi: { color: renk.marka700, fontSize: 13, fontWeight: "600" },
  adres: { fontSize: 14, color: renk.murekkep700 },
  iade: {
    borderWidth: 1,
    borderColor: renk.murekkep100,
    borderRadius: kose.s,
    padding: bosluk.s,
    gap: 4,
  },
  iadeNo: { fontSize: 13, fontWeight: "600", color: renk.murekkep900 },
  iadeTutar: { fontSize: 13, fontWeight: "700", color: renk.yesil },
});
