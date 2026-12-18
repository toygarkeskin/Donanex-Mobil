import { useWindowDimensions } from "react-native";
import { spacing } from "@/theme";

/** İki sütunlu ürün ızgarasında hücre genişliği; tek kalan son kart da diğerleriyle aynı boyda olur. */
export function useGridCellWidth() {
  return (useWindowDimensions().width - spacing.l * 2 - spacing.m) / 2;
}
