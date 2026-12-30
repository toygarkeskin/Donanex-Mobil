import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { TabBar } from "@/components/tab-bar";
import { useCart } from "@/features/cart/cart";
import { NewYearSnow } from "@/features/new-year/decorations";
import { colors } from "@/theme";

type IkonAdi = keyof typeof Ionicons.glyphMap;
function SekmeIkonu({ dolu, bos, color, focused, size }: { dolu: IkonAdi; bos: IkonAdi; color: unknown; focused: boolean; size: number }) {
  return <Ionicons name={focused ? dolu : bos} color={String(color)} size={size} />;
}
const ikon = (dolu: IkonAdi, bos: IkonAdi) =>
  function Ikon(p: { color: unknown; focused: boolean; size: number }) {
    return <SekmeIkonu dolu={dolu} bos={bos} {...p} />;
  };

export default function SekmeDuzeni() {
  const sepet = useCart();
  return (
    <>
    <Tabs
      tabBar={(p) => <TabBar {...p} />}
      screenOptions={{
        headerTitleAlign: "left",
        headerTitleStyle: { color: colors.murekkep900, fontWeight: "700", fontSize: 28, letterSpacing: -0.8 },
        headerStyle: { backgroundColor: colors.murekkep50 },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.murekkep50 }
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Ana sayfa", headerShown: false, tabBarIcon: ikon("home", "home-outline") }} />
      <Tabs.Screen name="urunler" options={{ title: "Ürünler", tabBarIcon: ikon("grid", "grid-outline") }} />
      <Tabs.Screen
        name="sepet"
        options={{
          title: "Sepetim",
          tabBarIcon: ikon("cart", "cart-outline"),
          tabBarBadge: sepet.itemCount ? (sepet.itemCount > 99 ? "99+" : sepet.itemCount) : undefined
        }}
      />
      <Tabs.Screen name="hesap" options={{ title: "Hesabım", tabBarIcon: ikon("person", "person-outline") }} />
    </Tabs>
    <NewYearSnow />
    </>
  );
}
