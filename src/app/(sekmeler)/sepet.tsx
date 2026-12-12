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
import { useToast } from "@/components/toast";
import { EmptyState, Button, Card, Notice, Loading, LoadError } from "@/components/ui";
import { RecommendationStrip } from "@/features/catalog/recommendation-strip";
import { spacing, radius, colors } from "@/theme";

export default function Sepet() {
  const router = useRouter();
  const sepet = useCart();
  const mesaj = useToast();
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

  return (
    <ScrollView
      contentContainerStyle={{
        paddingVertical: spacing.l,
        paddingBottom: spacing.xxl,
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
            {sepet.items.map((satir) => (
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
                    sepet.adetDegistir(satir.productId, satir.quantity - 1),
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
              <Button
                baslik="Siparişi tamamla"
                ikon="lock-closed"
                disabled={!sepet.canCheckout}
                onPress={() => router.push("/odeme")}
              />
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
        sorunlu && { borderColor: colors.amber, backgroundColor: colors.amberAcik },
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
        {satir.storeName ? (
          <Text style={st.magaza}>{satir.storeName}</Text>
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
                disabled={mesgul || satir.quantity <= 1}
                hitSlop={{ top: 6, bottom: 6, left: 6 }}
                style={[
                  st.adetDugme,
                  (mesgul || satir.quantity <= 1) && { opacity: 0.4 },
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
                hitSlop={{ top: 6, bottom: 6, right: 6 }}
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
        hitSlop={10}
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
    backgroundColor: colors.beyaz,
    borderRadius: radius.l,
    borderWidth: 1,
    borderColor: colors.murekkep100,
    padding: spacing.m,
    alignItems: "flex-start",
  },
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
  altSatir: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  adet: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.murekkep200,
    borderRadius: radius.s,
  },
  adetDugme: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  adetYazi: {
    minWidth: 28,
    textAlign: "center",
    fontWeight: "700",
    color: colors.murekkep900,
  },
  tutar: { fontSize: 15, fontWeight: "600", color: colors.murekkep900 },
  ozetBaslik: { fontSize: 16, fontWeight: "600", color: colors.murekkep900 },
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
  toplamDeger: { fontSize: 18, fontWeight: "600", color: colors.murekkep900 },
  not: { fontSize: 12, color: colors.murekkep500, textAlign: "center" },
});
