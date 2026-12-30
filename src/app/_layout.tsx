import { useEffect, useState } from "react";
import { View } from "react-native";
import { Stack, type ErrorBoundaryProps } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { loadServerUrl } from "@/lib/server";
import { loadGuestCartId } from "@/lib/api";
import { SessionProvider } from "@/features/auth/session";
import { CartProvider } from "@/features/cart/cart";
import { FavoritesProvider } from "@/features/catalog/favorites";
import { NewYearProvider } from "@/features/new-year/new-year";
import { ToastProvider } from "@/components/toast";
import { Loading, LoadError } from "@/components/ui";
import { deleteDataExports } from "@/features/account/data-export";
import { colors } from "@/theme";

/** Beklenmeyen çizim hatasında boş ekran yerine yeniden deneme. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1, justifyContent: "center", backgroundColor: colors.murekkep50 }}>
      <LoadError baslik="Bir şeyler ters gitti" mesaj="Ekran gösterilemedi." onTekrar={() => void retry()} />
    </View>
  );
}

/*
 * Kök düzen. Sunucu adresi ve misafir sepet kimliği diskten okunmadan hiçbir
 * istek atılmıyor; aksi halde ilk istek yanlış sunucuya ya da yeni bir boş
 * sepete giderdi.
 */
export default function KokDuzen() {
  const [basladi, setBasladi] = useState(false);

  useEffect(() => {
    deleteDataExports();
    Promise.all([loadServerUrl(), loadGuestCartId()]).finally(() => setBasladi(true));
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {basladi ? (
        <ToastProvider>
          <SessionProvider>
            <CartProvider>
              <FavoritesProvider>
              <NewYearProvider>
              <Stack
                screenOptions={{
                  headerTransparent: false,
                  headerShadowVisible: false,
                  headerStyle: { backgroundColor: colors.murekkep50 },
                  headerTintColor: colors.marka600,
                  headerTitleStyle: { color: colors.murekkep900, fontWeight: "700" },
                  headerBackTitle: "Geri",
                  headerBackButtonDisplayMode: "minimal",
                  contentStyle: { backgroundColor: colors.murekkep50 }
                }}
              >
                <Stack.Screen name="(sekmeler)" options={{ headerShown: false, title: "Donanex" }} />
                <Stack.Screen name="urun/[magaza]/[urun]" options={{ title: "Ürün" }} />
                <Stack.Screen name="magaza/[slug]" options={{ title: "Mağaza" }} />
                <Stack.Screen name="giris" options={{ title: "Giriş yap", presentation: "modal" }} />
                <Stack.Screen name="kayit" options={{ title: "Kayıt ol", presentation: "modal" }} />
                <Stack.Screen name="odeme/index" options={{ title: "Siparişi tamamla" }} />
                <Stack.Screen name="odeme/[siparis]" options={{ title: "Ödeme", headerBackVisible: false }} />
                <Stack.Screen name="siparisler/index" options={{ title: "Siparişlerim" }} />
                <Stack.Screen name="favoriler" options={{ title: "Favorilerim" }} />
                <Stack.Screen name="puanlar" options={{ title: "Puanlarım" }} />
                <Stack.Screen name="siparisler/[no]" options={{ title: "Sipariş" }} />
                <Stack.Screen name="iade-talebi" options={{ title: "İade talebi" }} />
                <Stack.Screen name="garanti-talebi" options={{ title: "Arıza bildir" }} />
                <Stack.Screen name="bildirimler" options={{ title: "Bildirimler" }} />
                <Stack.Screen name="sunucu" options={{ title: "Sunucu adresi" }} />
                <Stack.Screen name="siparis-takip" options={{ title: "Sipariş takibi" }} />
                <Stack.Screen name="magazalar" options={{ title: "Mağazalar" }} />
                <Stack.Screen name="marka/[slug]" options={{ title: "Marka" }} />
                <Stack.Screen name="adresler" options={{ title: "Adreslerim" }} />
                <Stack.Screen name="ayarlar" options={{ title: "Ayarlar" }} />
                <Stack.Screen name="guvenlik" options={{ title: "Güvenlik" }} />
                <Stack.Screen name="qr-onay" options={{ title: "QR ile giriş onayı" }} />
                <Stack.Screen name="talepler/index" options={{ title: "Destek taleplerim" }} />
                <Stack.Screen name="talepler/[id]" options={{ title: "Destek talebi" }} />
                <Stack.Screen name="destek" options={{ title: "Destek" }} />
                <Stack.Screen name="parola-unuttum" options={{ title: "Parolamı unuttum" }} />
                <Stack.Screen name="magaza-basvurusu" options={{ title: "Mağaza aç" }} />
                <Stack.Screen name="bilgi/index" options={{ title: "Yardım ve bilgiler" }} />
                <Stack.Screen name="bilgi/[anahtar]" options={{ title: "Bilgi" }} />
              </Stack>
              </NewYearProvider>
              </FavoritesProvider>
            </CartProvider>
          </SessionProvider>
        </ToastProvider>
      ) : (
        <Loading />
      )}
    </SafeAreaProvider>
  );
}
