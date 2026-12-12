import { Alert, Platform } from "react-native";

/** Geri alınamayan eylemden önce onay: telefonda sistem penceresi, web önizlemesinde tarayıcı onayı. */
export function confirmAction(baslik: string, mesaj: string, eylem: string, yap: () => void) {
  if (Platform.OS === "web") {
    if (globalThis.confirm?.(`${baslik}\n${mesaj}`)) yap();
    return;
  }
  Alert.alert(baslik, mesaj, [
    { text: "Vazgeç", style: "cancel" },
    { text: eylem, style: "destructive", onPress: yap }
  ]);
}
