import * as DocumentPicker from "expo-document-picker";
import { api } from "@/lib/api";

/*
 * Destek talebi ekleri — web'deki kurallarla aynı: PNG, JPEG, WebP ya da
 * PDF; en fazla 5 MB; bir talepte en fazla 5 ek. Sunucu da aynı kuralları
 * uyguluyor; burada denetlemek yalnızca kullanıcıya erken haber vermek için.
 */
export const ATTACHMENT_TYPES = ["image/png", "image/jpeg", "image/webp", "application/pdf"];
export const ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;
export const ATTACHMENT_MAX_COUNT = 5;

export interface PickedAttachment {
  uri: string;
  ad: string;
  tur: string;
  boyut?: number;
}

export const formatBytes = (bayt?: number | null) =>
  !bayt ? "" : bayt >= 1024 * 1024 ? `${(bayt / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bayt / 1024))} KB`;

/** Belge seçici; uygun olmayanlar için hata metinleri döner. */
export async function pickAttachments(kalanHak: number): Promise<{ ekler: PickedAttachment[]; hatalar: string[] }> {
  let sonuc: DocumentPicker.DocumentPickerResult;
  try {
    sonuc = await DocumentPicker.getDocumentAsync({ type: ATTACHMENT_TYPES, multiple: true, copyToCacheDirectory: true });
  } catch {
    return { ekler: [], hatalar: ["Dosya seçilemedi. Lütfen tekrar deneyin."] };
  }
  if (sonuc.canceled) return { ekler: [], hatalar: [] };
  const ekler: PickedAttachment[] = [];
  const hatalar: string[] = [];
  for (const d of sonuc.assets) {
    const tur = d.mimeType ?? "";
    if (ekler.length >= kalanHak) {
      hatalar.push(`En fazla ${ATTACHMENT_MAX_COUNT} dosya eklenebilir.`);
      break;
    }
    if (!ATTACHMENT_TYPES.includes(tur)) {
      hatalar.push(`${d.name}: yalnızca PNG, JPEG, WebP ve PDF eklenebilir.`);
      continue;
    }
    if (d.size && d.size > ATTACHMENT_MAX_BYTES) {
      hatalar.push(`${d.name}: en fazla 5 MB olabilir (${formatBytes(d.size)}).`);
      continue;
    }
    ekler.push({ uri: d.uri, ad: d.name, tur, boyut: d.size ?? undefined });
  }
  return { ekler, hatalar };
}

/** Eki talebe yükler (web'deki api.uploadNamed: ham gövde + dosya adı başlığı). */
export async function uploadAttachment(talepId: string, ek: PickedAttachment) {
  const blob = await (await fetch(ek.uri)).blob();
  return api(`/me/tickets/${talepId}/ekler`, {
    method: "POST",
    ham: blob,
    turu: ek.tur,
    basliklar: { "X-Dosya-Adi": encodeURIComponent(ek.ad) }
  });
}
