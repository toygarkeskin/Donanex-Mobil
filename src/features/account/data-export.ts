import { File, Paths } from "expo-file-system";

export const DATA_EXPORT_PREFIX = "donanex-verilerim-";

/*
 * "Verilerimi indir" kişisel veriyi önbelleğe yazıyor. Paylaşım penceresi
 * kapanır kapanmaz silmek hedef uygulamanın okumasını bozabildiği için dosya
 * çıkışta ve bir sonraki açılışta siliniyor.
 */
export function deleteDataExports(): void {
  try {
    for (const oge of Paths.cache.list()) {
      if (oge instanceof File && oge.name.startsWith(DATA_EXPORT_PREFIX)) oge.delete();
    }
  } catch {
    /* web önizlemesi ya da boş önbellek */
  }
}
