/*
 * Biçimlendirme: web sitesindeki lib/format.js ile aynı çıktı ("₺80.497,00",
 * "16 Kas 2026 14:05", "3 saat önce").
 *
 * Intl KULLANILMIYOR: telefondaki JavaScript motoru Hermes'te Intl eksik.
 * iOS'ta Intl.RelativeTimeFormat hiç yok (modül yüklenirken "undefined cannot
 * be used as a constructor" ile uygulama açılmıyordu), NumberFormat /
 * DateTimeFormat ve toLocaleString de platforma göre farklı ya da yerelsiz
 * sonuç veriyor. Biçimler sabit ve Türkçe; elle yazmak her cihazda aynı sonucu
 * veriyor.
 */
export type Money = { cents: number; amount?: string; currency?: string } | null | undefined;

const AYLAR = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const iki = (n: number) => (n < 10 ? "0" : "") + n;

/** 1234567 → "1.234.567" (binlik ayırıcı nokta). */
function binlik(tam: number): string {
  return String(tam).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Sayıyı Türkçe yazar: 4.5 → "4,5", 1234 → "1.234". */
export function formatNumber(deger: number, basamak?: number): string {
  if (!Number.isFinite(deger)) return "—";
  const isaret = deger < 0 ? "-" : "";
  const mutlak = Math.abs(deger);
  const metin = basamak === undefined ? String(Math.round(mutlak * 100) / 100) : mutlak.toFixed(basamak);
  const [tam, kesir] = metin.split(".");
  return isaret + binlik(Number(tam)) + (kesir ? "," + kesir : "");
}

export function formatMoney(deger: Money | number): string {
  if (deger === null || deger === undefined) return "—";
  const kurus = Math.round(Number(typeof deger === "object" ? deger.cents : deger) || 0);
  const isaret = kurus < 0 ? "-" : "";
  const mutlak = Math.abs(kurus);
  return `${isaret}₺${binlik(Math.floor(mutlak / 100))},${iki(mutlak % 100)}`;
}

export function formatDate(deger: string | Date | null | undefined, saatli = true): string {
  if (!deger) return "—";
  const d = new Date(deger);
  if (Number.isNaN(d.getTime())) return "—";
  const gun = `${d.getDate()} ${AYLAR[d.getMonth()]} ${d.getFullYear()}`;
  return saatli ? `${gun} ${iki(d.getHours())}:${iki(d.getMinutes())}` : gun;
}

const BIRIMLER: [string, number][] = [
  ["yıl", 365 * 86400],
  ["ay", 30 * 86400],
  ["gün", 86400],
  ["saat", 3600],
  ["dakika", 60]
];

export function timeAgo(deger: string | null | undefined): string {
  if (!deger) return "";
  const d = new Date(deger);
  if (Number.isNaN(d.getTime())) return "";
  const saniye = Math.round((d.getTime() - Date.now()) / 1000);
  for (const [birim, uzunluk] of BIRIMLER) {
    if (Math.abs(saniye) < uzunluk) continue;
    const n = Math.round(Math.abs(saniye) / uzunluk);
    if (n === 1 && birim === "gün") return saniye < 0 ? "dün" : "yarın";
    return saniye < 0 ? `${n} ${birim} önce` : `${n} ${birim} sonra`;
  }
  return "az önce";
}

/** Türkçe büyük harf: "istanbul" → "İSTANBUL" (toLocaleUpperCase Hermes'te yerelsiz). */
export function toUpperCaseTr(metin: string): string {
  return metin.replace(/i/g, "İ").replace(/ı/g, "I").toUpperCase();
}

export const ORDER_STATUS: Record<string, { etiket: string; ton: Tone }> = {
  pending_payment: { etiket: "Ödeme bekleniyor", ton: "uyari" },
  paid: { etiket: "Ödendi", ton: "bilgi" },
  payment_failed: { etiket: "Ödeme başarısız", ton: "kotu" },
  cancelled: { etiket: "İptal edildi", ton: "kotu" },
  completed: { etiket: "Tamamlandı", ton: "iyi" }
};

export const PACKAGE_STATUS: Record<string, { etiket: string; ton: Tone }> = {
  pending: { etiket: "Bekliyor", ton: "uyari" },
  preparing: { etiket: "Hazırlanıyor", ton: "bilgi" },
  shipped: { etiket: "Kargoya verildi", ton: "bilgi" },
  delivered: { etiket: "Teslim edildi", ton: "iyi" },
  cancelled: { etiket: "İptal edildi", ton: "kotu" },
  refunded: { etiket: "İade edildi", ton: "kotu" }
};

export const TICKET_STATUS: Record<string, { etiket: string; ton: Tone }> = {
  open: { etiket: "Açık", ton: "uyari" },
  in_progress: { etiket: "İnceleniyor", ton: "bilgi" },
  answered: { etiket: "Yanıtlandı", ton: "iyi" },
  closed: { etiket: "Kapatıldı", ton: "bilgi" }
};

export const CART_ISSUE: Record<string, string> = {
  removed: "Bu ürün kaldırılmış.",
  unavailable: "Bu ürün şu anda satışta değil.",
  insufficient_stock: "Stok yetersiz, adedi azaltın."
};

export type Tone = "iyi" | "bilgi" | "uyari" | "kotu";

export const RETURN_STATUS: Record<string, { etiket: string; ton: Tone }> = {
  requested: { etiket: "İnceleniyor", ton: "uyari" },
  approved: { etiket: "Onaylandı, ürün bekleniyor", ton: "bilgi" },
  rejected: { etiket: "Reddedildi", ton: "kotu" },
  completed: { etiket: "Tamamlandı", ton: "iyi" }
};

/** İade sebepleri; sunucudaki anahtarlarla aynı (web: lib/format.js). */
export const RETURN_REASON: Record<string, string> = {
  defective: "Ürün arızalı / çalışmıyor",
  wrong_item: "Yanlış ürün gönderildi",
  not_as_described: "Ürün açıklamayla uyuşmuyor",
  damaged_in_shipping: "Kargoda hasar görmüş",
  changed_mind: "Vazgeçtim (cayma hakkı)",
  other: "Diğer"
};

export interface ReturnRequest {
  id: string;
  reference: string;
  status: string;
  reason: string;
  note: string | null;
  storeNote: string | null;
  refund: Money;
  createdAt: string;
  items: { productId: string; name: string; quantity: number; condition: string | null }[];
}

interface IadeliPaket {
  status: string;
  returnableUntil?: string | null;
  items: { productId: string; quantity: number }[];
  returns?: ReturnRequest[];
}

/** Paketteki üründen iade istenebilecek adet: reddedilmemiş taleplerdekiler düşülür. */
export function returnableQuantity(paket: IadeliPaket, productId: string): number {
  const kalem = paket.items.find((i) => i.productId === productId);
  if (!kalem) return 0;
  const istenen = (paket.returns ?? [])
    .filter((r) => r.status !== "rejected")
    .flatMap((r) => r.items)
    .filter((i) => i.productId === productId)
    .reduce((t, i) => t + i.quantity, 0);
  return Math.max(0, kalem.quantity - istenen);
}

/** Paket için şimdi yeni iade talebi açılabilir mi? */
export function canOpenReturn(paket: IadeliPaket, simdi = Date.now()): boolean {
  if (paket.status !== "delivered" || !paket.returnableUntil) return false;
  if (new Date(paket.returnableUntil).getTime() < simdi) return false;
  if ((paket.returns ?? []).some((r) => r.status === "requested" || r.status === "approved")) return false;
  return paket.items.some((i) => returnableQuantity(paket, i.productId) > 0);
}

export const WARRANTY_STATUS: Record<string, { etiket: string; ton: Tone }> = {
  requested: { etiket: "İnceleniyor", ton: "uyari" },
  approved: { etiket: "Kabul edildi, ürün bekleniyor", ton: "bilgi" },
  rejected: { etiket: "Reddedildi", ton: "kotu" },
  resolved: { etiket: "Sonuçlandı", ton: "iyi" }
};

export const WARRANTY_OUTCOME: Record<string, string> = {
  repaired: "Onarıldı",
  replaced: "Yenisiyle değiştirildi",
  refunded: "Ücreti iade edildi"
};

export interface WarrantyClaim {
  id: string;
  reference: string;
  status: string;
  resolution: string | null;
  productId: string;
  productName: string;
  quantity: number;
  description: string;
  storeNote: string | null;
  refund: Money;
  createdAt: string;
}

interface GarantiliPaket {
  status: string;
  warrantyUntil?: string | null;
  items: { productId: string; quantity: number }[];
  returns?: ReturnRequest[];
  warrantyClaims?: WarrantyClaim[];
}

/** Garanti talebi açılabilecek adet: tamamlanmış iadeler ve açık talepler düşülür (web: lib/format.js). */
export function warrantyQuantity(paket: GarantiliPaket, productId: string): number {
  const kalem = paket.items.find((i) => i.productId === productId);
  if (!kalem) return 0;
  const iade = (paket.returns ?? [])
    .filter((r) => r.status === "completed")
    .flatMap((r) => r.items)
    .filter((i) => i.productId === productId)
    .reduce((t, i) => t + i.quantity, 0);
  const acik = (paket.warrantyClaims ?? [])
    .filter((w) => w.productId === productId && (w.status === "requested" || w.status === "approved"))
    .reduce((t, w) => t + w.quantity, 0);
  return Math.max(0, kalem.quantity - iade - acik);
}

export function canOpenWarranty(paket: GarantiliPaket, simdi = Date.now()): boolean {
  if (paket.status !== "delivered" || !paket.warrantyUntil) return false;
  if (new Date(paket.warrantyUntil).getTime() < simdi) return false;
  return paket.items.some((i) => warrantyQuantity(paket, i.productId) > 0);
}
