import { confirmAction } from "@/lib/confirm";
import { useCallback, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import Constants from "expo-constants";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/lib/api";
import { canChangeServer, getServerUrl } from "@/lib/server";
import { useSession } from "@/features/auth/session";
import { DEMO } from "@/lib/demo";
import { Button, Card } from "@/components/ui";
import { PressScale } from "@/components/motion";
import { Reveal } from "@/components/reveal";
import { useTabBarSpace } from "@/components/tab-bar";
import { followScroll } from "@/components/tab-bar-state";
import { useToast } from "@/components/toast";
import { toUpperCaseTr } from "@/lib/format";
import { spacing, radius, colors } from "@/theme";

type IkonAdi = keyof typeof Ionicons.glyphMap;

function Kisayol({ ikon, baslik, rozet, onPress }: { ikon: IkonAdi; baslik: string; rozet?: number; onPress: () => void }) {
  return (
    <PressScale
      oran={0.94}
      style={st.kisayol}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={rozet ? `${baslik}, ${rozet} okunmamış` : baslik}
    >
      <Ionicons name={ikon} size={24} color={colors.marka600} />
      <Text style={st.kisayolYazi}>{baslik}</Text>
      {rozet ? (
        <View style={[st.rozet, st.kisayolRozet]}>
          <Text style={st.rozetYazi}>{rozet > 99 ? "99+" : rozet}</Text>
        </View>
      ) : null}
    </PressScale>
  );
}

/** Başlıklı liste grubu. */
function Grup({ baslik, sira, children }: { baslik: string; sira: number; children: ReactNode }) {
  return (
    <Reveal sira={sira} style={{ gap: spacing.s }}>
      <Text style={st.grupBaslik} accessibilityRole="header">
        {baslik}
      </Text>
      <View style={st.grup}>{children}</View>
    </Reveal>
  );
}

function Satir({ ikon, baslik, alt, onPress }: { ikon: IkonAdi; baslik: string; alt?: string; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [st.satir, pressed && { backgroundColor: colors.murekkep50 }]} onPress={onPress} accessibilityRole="button">
      <View style={st.satirIkon}>
        <Ionicons name={ikon} size={20} color={colors.marka600} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={st.satirBaslik}>{baslik}</Text>
        {alt ? (
          <Text style={st.satirAlt} numberOfLines={1}>
            {alt}
          </Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.murekkep300} />
    </Pressable>
  );
}

export default function Hesap() {
  const router = useRouter();
  const altBosluk = useTabBarSpace();
  const mesaj = useToast();
  const { kullanici, cikis, hazir } = useSession();
  const [okunmamis, setOkunmamis] = useState(0);

  // Sekmeye her dönüldüğünde okunmamış sayısı tazeleniyor.
  useFocusEffect(
    useCallback(() => {
      if (!kullanici) return;
      api
        .get<{ unread: number }>("/me/notifications/unread-count")
        .then((r) => setOkunmamis(r.unread ?? 0))
        .catch(() => {});
    }, [kullanici])
  );

  function cikisSor() {
    const yap = async () => {
      await cikis();
      mesaj("Çıkış yapıldı.", "bilgi");
    };
    confirmAction("Çıkış yap", "Hesabınızdan çıkmak istiyor musunuz?", "Çıkış yap", () => void yap());
  }

  return (
    <ScrollView onScroll={followScroll} scrollEventThrottle={16} contentContainerStyle={{ padding: spacing.l, gap: spacing.xl, paddingBottom: altBosluk + spacing.s }}>
      {kullanici ? (
        <>
          <View style={st.profil}>
            <View style={st.avatar}>
              <Text style={st.avatarYazi}>{toUpperCaseTr(kullanici.fullName.slice(0, 1))}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.profilAd}>{kullanici.fullName}</Text>
              <Text style={st.profilEposta}>{kullanici.email}</Text>
            </View>
          </View>
          {/* En sık kullanılan üç iş tek dokunuşta; gerisi aşağıdaki listede. */}
          <View style={st.kisayollar}>
            <Kisayol ikon="receipt-outline" baslik="Siparişlerim" onPress={() => router.push("/siparisler")} />
            <Kisayol ikon="notifications-outline" baslik="Bildirimler" rozet={okunmamis} onPress={() => router.push("/bildirimler")} />
            <Kisayol ikon="chatbubbles-outline" baslik="Destek" onPress={() => router.push("/talepler")} />
          </View>
        </>
      ) : (
        <Card style={{ gap: spacing.m }}>
          <Text style={st.ad}>{"Donanex’e hoş geldiniz"}</Text>
          <Text style={st.eposta}>{DEMO ? "Örnek bir müşterinin hesabını parolasız gezin." : "Siparişlerinizi takip etmek, yorum yazmak ve soru sormak için giriş yapın."}</Text>
          <Button baslik={DEMO ? "Demo hesabını aç" : "Giriş yap"} ikon="log-in-outline" onPress={() => router.push("/giris")} disabled={!hazir} />
          {DEMO ? null : <Button baslik="Kayıt ol" tur="ikincil" onPress={() => router.push("/kayit")} disabled={!hazir} />}
        </Card>
      )}

      <Grup baslik="Alışveriş" sira={0}>
        {kullanici ? (
          <>
            <Satir ikon="heart-outline" baslik="Favorilerim" alt="Beğendiğiniz ürünler" onPress={() => router.push("/favoriler")} />
            <Satir ikon="ribbon-outline" baslik="Puanlarım" alt="Bakiye ve puan hareketleri" onPress={() => router.push("/puanlar")} />
            <Satir ikon="location-outline" baslik="Adreslerim" alt="Ödemede hazır gelir" onPress={() => router.push("/adresler")} />
          </>
        ) : null}
        <Satir ikon="business-outline" baslik="Mağazalar" onPress={() => router.push("/magazalar")} />
        {DEMO ? null : (
          <Satir ikon="search-outline" baslik="Sipariş takibi" alt="Üye olmadan verilen siparişler için" onPress={() => router.push("/siparis-takip")} />
        )}
      </Grup>

      {kullanici ? (
        <Grup baslik="Hesap ve güvenlik" sira={1}>
          <Satir ikon="settings-outline" baslik="Ayarlar" alt="Hesap bilgileri, e-posta doğrulama, parola, iki adımlı doğrulama" onPress={() => router.push("/ayarlar")} />
          <Satir ikon="shield-checkmark-outline" baslik="Güvenlik" alt="Oturumlar, güvenlik puanı" onPress={() => router.push("/guvenlik")} />
          {DEMO ? null : (
            <Satir ikon="qr-code-outline" baslik="QR ile giriş onayla" alt="Bilgisayardaki girişi bu telefondan onayla" onPress={() => router.push("/qr-onay")} />
          )}
          <Satir
            ikon="storefront-outline"
            baslik={kullanici.stores?.length ? "Mağazam" : "Mağaza aç"}
            alt={kullanici.stores?.length ? "Mağaza paneli web sitesinde" : "Donanex'te satış yapın"}
            onPress={() => router.push("/magaza-basvurusu")}
          />
        </Grup>
      ) : null}

      <Grup baslik="Yardım" sira={2}>
        {kullanici || DEMO ? null : <Satir ikon="help-buoy-outline" baslik="Destek" alt="Bize yazın" onPress={() => router.push("/destek")} />}
        <Satir ikon="information-circle-outline" baslik="Yardım ve bilgiler" alt="SSS, iade, KVKK, sözleşmeler" onPress={() => router.push("/bilgi")} />
        {canChangeServer() ? (
          <Satir ikon="server-outline" baslik="Sunucu adresi" alt={getServerUrl()} onPress={() => router.push("/sunucu")} />
        ) : null}
      </Grup>

      {kullanici ? <Button baslik="Çıkış yap" tur="ikincil" ikon="log-out-outline" onPress={cikisSor} /> : null}

      <Text style={st.surum}>Donanex Mobil {Constants.expoConfig?.version} · Mağaza ve yönetim panelleri web sitesinde.</Text>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  profil: { flexDirection: "row", alignItems: "center", gap: spacing.m, backgroundColor: colors.beyaz, borderRadius: radius.xl, padding: 20 },
  profilAd: { fontSize: 22, fontWeight: "700", letterSpacing: -0.5, color: colors.murekkep900 },
  profilEposta: { fontSize: 14, color: colors.murekkep500 },
  kisayollar: { flexDirection: "row", gap: spacing.m },
  kisayol: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    paddingVertical: spacing.l,
    backgroundColor: colors.beyaz,
    borderRadius: radius.xl
  },
  kisayolYazi: { fontSize: 12, fontWeight: "700", color: colors.murekkep800 },
  kisayolRozet: { position: "absolute", top: 8, right: 8 },
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.marka600, alignItems: "center", justifyContent: "center" },
  avatarYazi: { color: colors.beyaz, fontSize: 22, fontWeight: "600" },
  ad: { fontSize: 26, fontWeight: "700", letterSpacing: -0.7, color: colors.murekkep900 },
  eposta: { fontSize: 16, color: colors.murekkep500, lineHeight: 22 },
  grupBaslik: { fontSize: 20, fontWeight: "700", letterSpacing: -0.4, color: colors.murekkep900 },
  grup: { backgroundColor: colors.beyaz, borderRadius: radius.xl, overflow: "hidden" },
  satir: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.m,
    paddingHorizontal: spacing.l,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.murekkep100
  },
  satirIkon: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.marka50, alignItems: "center", justifyContent: "center" },
  satirBaslik: { fontSize: 16, fontWeight: "600", color: colors.murekkep900 },
  satirAlt: { fontSize: 13, color: colors.murekkep500 },
  rozet: { backgroundColor: colors.kirmizi, borderRadius: 10, minWidth: 20, height: 20, paddingHorizontal: 5, alignItems: "center", justifyContent: "center" },
  rozetYazi: { color: colors.beyaz, fontSize: 11, fontWeight: "600" },
  surum: { textAlign: "center", fontSize: 12, color: colors.murekkep500 }
});
