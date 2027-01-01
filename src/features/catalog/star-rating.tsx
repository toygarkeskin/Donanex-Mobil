import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { formatNumber } from "@/lib/format";
import { colors } from "@/theme";

/** Salt okunur yıldızlar; kesirli puan yarım yıldıza yuvarlanır. */
export function StarRating({ puan, boyut = 14 }: { puan: number; boyut?: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 1 }} accessible accessibilityLabel={`5 üzerinden ${formatNumber(puan)} puan`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const kalan = puan - i;
        const ad = kalan >= 0.75 ? "star" : kalan >= 0.25 ? "star-half" : "star-outline";
        return <Ionicons key={i} name={ad} size={boyut} color={kalan >= 0.25 ? colors.amber : colors.murekkep300} />;
      })}
    </View>
  );
}

/** Puan seçici: her yıldız ayrı düğme, ekran okuyucu "3 yıldız" der. */
export function StarPicker({ deger, degisti }: { deger: number; degisti: (p: number) => void }) {
  return (
    <View style={{ flexDirection: "row", marginHorizontal: -6 }} accessibilityRole="radiogroup" accessibilityLabel="Puan">
      {[1, 2, 3, 4, 5].map((i) => (
        <Pressable
          key={i}
          onPress={() => degisti(i)}
          accessibilityRole="radio"
          accessibilityState={{ checked: deger === i }}
          accessibilityLabel={`${i} yıldız`}
          style={{ padding: 6 }}
        >
          <Ionicons name={i <= deger ? "star" : "star-outline"} size={32} color={i <= deger ? colors.amber : colors.murekkep300} />
        </Pressable>
      ))}
    </View>
  );
}
