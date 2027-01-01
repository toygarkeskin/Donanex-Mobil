import { Platform } from "react-native";
import * as Crypto from "expo-crypto";
import { File, Paths } from "expo-file-system";
import type { ImagePickerAsset, ImagePickerOptions } from "expo-image-picker";

/*
 * Yorum fotoğrafları herkese açık yayınlanır. Seçicinin verdiği dosya Android'de
 * çekim bilgilerini (tarih, telefon modeli, bazen konum) taşır, iPhone'da ise
 * sunucunun kabul etmediği HEIC olabilir. Seçicinin base64 çıktısı iki platformda da
 * yeniden çizilmiş, çekim bilgisi taşımayan JPEG'dir; bu yüzden dosya değil o gönderilir.
 */
const EN_FAZLA_BAYT = 2 * 1024 * 1024;
const WEB_TURLERI = ["image/png", "image/jpeg", "image/webp"];

export const REVIEW_PHOTO_OPTIONS = {
  mediaTypes: ["images"],
  allowsMultipleSelection: true,
  // 1 olursa seçici görseli yeniden çizmez ve çekim bilgileri base64 çıktıda da kalır.
  quality: 0.5,
  base64: true
} satisfies ImagePickerOptions;

/** Fotoğraf gönderilemiyorsa nedeni; gönderilebiliyorsa null. */
export function reviewPhotoProblem(foto: ImagePickerAsset): string | null {
  const okunur = Platform.OS === "web" ? WEB_TURLERI.includes(foto.mimeType ?? "") : !!foto.base64?.startsWith("/9j/");
  if (!okunur) return "Bu fotoğraf okunamadı. Başka bir fotoğraf seçin.";
  // Seçicinin bildirdiği boyut özgün dosyanındır; gönderilen verinin boyu ölçülür.
  const boyut = foto.base64 ? Math.floor((foto.base64.length * 3) / 4) : (foto.fileSize ?? 0);
  return boyut > EN_FAZLA_BAYT ? "Fotoğraf en fazla 2 MB olabilir." : null;
}

/** Fotoğrafı gönderilecek haliyle `gonder`e verir; geçici dosya iş bitince silinir. */
export async function withReviewPhoto<T>(foto: ImagePickerAsset, gonder: (veri: Blob, tur: string) => Promise<T>): Promise<T> {
  // Web önizlemesinde dosya yazılamaz: seçilen dosya olduğu gibi gider.
  if (Platform.OS === "web") return gonder(await (await fetch(foto.uri)).blob(), foto.mimeType ?? "image/jpeg");
  const gecici = new File(Paths.cache, `yorum-${Crypto.randomUUID()}.jpg`);
  try {
    await gecici.write(foto.base64 ?? "", { encoding: "base64" });
    return await gonder(await (await fetch(gecici.uri)).blob(), "image/jpeg");
  } finally {
    try {
      gecici.delete();
    } catch {
      /* dosya hiç yazılamadı */
    }
  }
}
