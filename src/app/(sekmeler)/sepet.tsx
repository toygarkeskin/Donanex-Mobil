import { errorMessage } from "@/lib/errors";
import { useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { formatMoney, CART_ISSUE } from "@/lib/format";
import { imageSource } from "@/lib/server";
import { useCart, type CartLine } from "@/features/cart/cart";
import { FloatingBar } from "@/components/motion";
import { useTabBarSpace } from "@/components/tab-bar";
import { followScroll } from "@/components/tab-bar-state";
import { useToast } from "@/components/toast";
import { EmptyState, Button, Card, Notice, Loading, LoadError } from "@/components/ui";
import { RecommendationStrip } from "@/features/catalog/recommendation-strip";
import { spacing, radius, colors } from "@/theme";

export default function Sepet() {
  const router = useRouter();
  const sepet = useCart();
  const mesaj = useToast();
  const altBosluk = useTabBarSpace();
  const [mesgul, setMesgul] = useState<string | null>(null);
  const [yenileniyor, setYenileniyor] = useState(false);

  async function islem(urunId: string, fn: () => Promise<void>) {
    setMesgul(urunId);
    try {
      await fn();
    } catch (e) {
      mesaj(errorMessage(e), "hata");
    } finally {
      setMesgul(null);
    }
  }

  const urunIdleri = sepet.items.map((i) => i.productId);
  // Her mağaza kendi paketini gönderiyor: satırlar mağazaya göre gruplanır.
  const gruplar = new Map<string, CartLine[]>();
  for (const satir of sepet.items) {
    const ad = satir.storeName ?? "Diğer";
    gruplar.set(ad, [...(gruplar.get(ad) ?? []), satir]);
  }

  return (
    <View style={{ flex: 1 }}>
    <ScrollView
      onScroll={followScroll}
      scrollEventThrottle={16}
      contentContainerStyle={{
        paddingTop: spacing.s,
        paddingBottom: altBosluk + (sepet.items.length ? 84 : spacing.s),
      }}
      refreshControl={
        <RefreshControl
          refreshing={yenileniyor}
          onRefresh={async () => {
            setYenileniyor(true);
            await sepet.yukle();
            setYenileniyor(false);
          }}
          tintColor={colors.marka600}
        />
      }
    >
      {!sepet.yuklendi ? <Loading /> : null}

      {sepet.yuklendi && sepet.hata && !sepet.items.length ? (
        <LoadError
          baslik="Sepet yüklenemedi"
          mesaj={sepet.hata}
          onTekrar={() => void sepet.yukle()}
        />
      ) : null}
      {sepet.hata && sepet.items.length ? (
        <View style={{ paddingHorizontal: spacing.l, marginBottom: spacing.m }}>
          <Notice ton="kotu">{sepet.hata} Gösterilen sepet güncel olmayabilir.</Notice>
        </View>
      ) : null}

      {sepet.yuklendi && !sepet.hata && !sepet.items.length ? (
        <>
          <EmptyState
            ikon="cart-outline"
            baslik="Sepetiniz boş"
            aciklama="Ürünleri gezip sepetinize ekleyebilirsiniz. Üye olmanıza gerek yok."
          >
            <Button
              baslik="Ürünlere git"
              onPress={() => router.push("/urunler")}
            />
          </EmptyState>
          <RecommendationStrip baslik="Bunlara göz atabilirsiniz" urunIdleri={[]} />
        </>
      ) : null}

      {sepet.items.length ? (
        <>
          <View style={{ paddingHorizontal: spacing.l, gap: spacing.m }}>
            {[...gruplar].map(([magaza, satirlar]) => (
              <View key={magaza} style={st.grup}>
                <View style={st.grupBaslik}>
                  <Ionicons name="storefront-outline" size={18} color={colors.marka600} />
                  <Text style={st.grupAd} numberOfLines={1}>
                    {magaza}
                  </Text>
                  <Text style={st.magaza}>Kargo ücretsiz</Text>
                </View>
            {satirlar.map((satir) => (
              <Satir
                key={satir.productId}
                satir={satir}
                mesgul={mesgul === satir.productId}
                ac={() =>
                  satir.slug &&
                  satir.storeSlug &&
                  router.push(`/urun/${satir.storeSlug}/${satir.slug}`)
                }
                azalt={() =>
                  islem(satir.productId, () =>
                    // Stok adedin altına düştüyse tek tek azaltmayı sunucu reddeder: doğrudan stoğa inilir.
                    sepet.adetDegistir(satir.productId, Math.min(satir.quantity - 1, satir.stock)),
                  )
                }
                artir={() =>
                  islem(satir.productId, () =>
                    sepet.adetDegistir(satir.productId, satir.quantity + 1),
                  )
                }
                cikar={() =>
                  islem(satir.productId, () => sepet.cikar(satir.productId))
                }
              />
            ))}
              </View>
            ))}

            <Card style={{ gap: spacing.s }}>
              <Text style={st.ozetBaslik}>Sipariş özeti</Text>
              <View style={st.ozetSatir}>
                <Text style={st.ozetEtiket}>
                  Ara toplam ({sepet.itemCount} ürün)
                </Text>
                <Text style={st.ozetDeger}>{formatMoney(sepet.subtotal)}</Text>
              </View>
              <View style={st.ozetSatir}>
                <Text style={st.ozetEtiket}>Kargo</Text>
                <Text style={[st.ozetDeger, { color: colors.yesil }]}>
                  Ücretsiz
                </Text>
              </View>
              <View style={[st.ozetSatir, st.toplam]}>
                <Text style={st.toplamEtiket}>Toplam</Text>
                <Text style={st.toplamDeger}>{formatMoney(sepet.subtotal)}</Text>
              </View>
              {sepet.hasIssues ? (
                <Text style={{ color: "#92400e", fontSize: 13 }}>
                  Sepetteki bazı ürünlerde sorun var; önce onları düzeltin.
                </Text>
              ) : null}
              <Text style={st.not}>Üye olmadan da sipariş verebilirsiniz.</Text>
            </Card>
          </View>
          <RecommendationStrip
            baslik="Bunları da alabilirsiniz"
            urunIdleri={urunIdleri}
          />
        </>
      ) : null}
    </ScrollView>
      {sepet.items.length ? (
        <FloatingBar alt={altBosluk - 2}>
          <View style={{ flexShrink: 1, paddingLeft: spacing.l }}>
            <Text style={st.magaza}>Toplam</Text>
            <Text style={st.toplamDeger}>{formatMoney(sepet.subtotal)}</Text>
          </View>
          <Button
            baslik="Siparişi tamamla"
            disabled={!sepet.canCheckout}
            onPress={() => router.push("/odeme")}
            style={{ flex: 1, paddingHorizontal: spacing.s }}
          />
        </FloatingBar>
      ) : null}
    </View>
  );
}

function Satir({
  satir,
  mesgul,
  ac,
  azalt,
  artir,
  cikar,
}: {
  satir: CartLine;
  mesgul: boolean;
  ac: () => void;
  azalt: () => void;
  artir: () => void;
  cikar: () => void;
}) {
  const sorunlu = !satir.available;
  return (
    <View
      style={[
        st.satir,
        sorunlu && { backgroundColor: colors.amberAcik },
      ]}
    >
      <Pressable
        onPress={ac}
        style={st.gorsel}
        accessibilityRole="link"
        accessibilityLabel={satir.name}
      >
        {satir.imageUrl ? (
          <Image
            source={imageSource(satir.imageUrl)}
            style={{ flex: 1 }}
            contentFit="contain"
          />
        ) : null}
      </Pressable>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={st.ad} numberOfLines={2} onPress={ac}>
          {satir.name}
        </Text>
        {satir.variantLabel ? (
          <Text style={st.magaza}>{satir.variantLabel}</Text>
        ) : null}
        {sorunlu ? (
          <Text style={st.sorun}>
            {CART_ISSUE[satir.issue ?? ""] ?? "Bu ürün sipariş edilemiyor."}
          </Text>
        ) : null}
        <View style={st.altSatir}>
          {satir.available || satir.issue === "insufficient_stock" ? (
            <View style={st.adet}>
              <Pressable
                onPress={azalt}
                disabled={mesgul || satir.quantity <= 1 || satir.stock < 1}
                style={[
                  st.adetDugme,
                  (mesgul || satir.quantity <= 1 || satir.stock < 1) && { opacity: 0.4 },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`${satir.name} adedini azalt`}
              >
                <Ionicons name="remove" size={16} color={colors.murekkep800} />
              </Pressable>
              <Text
                style={st.adetYazi}
                accessibilityLabel={`Adet ${satir.quantity}`}
              >
                {satir.quantity}
              </Text>
              <Pressable
                onPress={artir}
                disabled={mesgul || satir.quantity >= satir.stock}
                style={[
                  st.adetDugme,
                  (mesgul || satir.quantity >= satir.stock) && { opacity: 0.4 },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`${satir.name} adedini artır`}
              >
                <Ionicons name="add" size={16} color={colors.murekkep800} />
              </Pressable>
            </View>
          ) : (
            <View />
          )}
          <Text style={st.tutar}>{formatMoney(satir.lineTotal)}</Text>
        </View>
      </View>
      <Pressable
        onPress={cikar}
        disabled={mesgul}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel={`${satir.name} sepetten kaldır`}
      >
        <Ionicons name="trash-outline" size={20} color={colors.murekkep400} />
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  satir: {
    flexDirection: "row",
    gap: spacing.m,
    padding: spacing.l,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.murekkep200,
    alignItems: "flex-start",
  },
  grup: { backgroundColor: colors.beyaz, borderRadius: radius.xl, overflow: "hidden" },
  grupBaslik: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.s,
    paddingHorizontal: spacing.l,
    paddingVertical: 14,
  },
  grupAd: { flex: 1, fontSize: 15, fontWeight: "600", color: colors.murekkep900 },
  gorsel: {
    width: 76,
    height: 76,
    borderRadius: radius.m,
    backgroundColor: colors.beyaz,
    padding: 4,
  },
  ad: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.murekkep900,
    lineHeight: 19,
  },
  magaza: { fontSize: 12, color: colors.murekkep500 },
  sorun: { fontSize: 12, color: "#92400e", fontWeight: "600" },
  // Dar ekranda tutar, adet düğmelerinin altına iner.
  altSatir: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  adet: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.murekkep50,
    borderRadius: radius.tam,
  },
  adetDugme: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  adetYazi: {
    minWidth: 20,
    textAlign: "center",
    fontWeight: "700",
    color: colors.murekkep900,
  },
  tutar: { fontSize: 15, fontWeight: "600", color: colors.murekkep900 },
  ozetBaslik: { fontSize: 20, fontWeight: "700", letterSpacing: -0.4, color: colors.murekkep900 },
  ozetSatir: { flexDirection: "row", justifyContent: "space-between" },
  ozetEtiket: { color: colors.murekkep600, fontSize: 14 },
  ozetDeger: { color: colors.murekkep900, fontSize: 14, fontWeight: "600" },
  toplam: {
    borderTopWidth: 1,
    borderTopColor: colors.murekkep100,
    paddingTop: spacing.s,
    marginBottom: spacing.s,
  },
  toplamEtiket: { fontSize: 16, fontWeight: "700", color: colors.murekkep900 },
  toplamDeger: { fontSize: 20, fontWeight: "700", letterSpacing: -0.5, color: colors.murekkep900 },
  not: { fontSize: 12, color: colors.murekkep500, textAlign: "center" },
});
