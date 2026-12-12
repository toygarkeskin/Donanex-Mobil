import { File, Paths } from "expo-file-system";

export const VERI_DOSYASI_ONEKI = "donanex-verilerim-";

/*
 * "Verilerimi indir" kişisel veriyi önbelleğe yazıyor. Paylaşım penceresi
 * kapanır kapanmaz silmek hedef uygulamanın okumasını bozabildiği için dosya
 * çıkışta ve bir sonraki açılışta siliniyor.
 */
export function veriDosyalariniSil(): void {
  try {
    for (const oge of Paths.cache.list()) {
      if (oge instanceof File && oge.name.startsWith(VERI_DOSYASI_ONEKI)) oge.delete();
    }
  } catch {
    /* web önizlemesi ya da boş önbellek */
  }
}
