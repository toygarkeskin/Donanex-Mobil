import { STORAGE_KEYS, settingsStore } from "@/lib/storage";
import { canChangeServer, getServerUrl } from "@/lib/server";
import { DEMO, DEMO_MESAJI, isAllowedInDemo } from "@/lib/demo";
import type { RefreshResult } from "@/features/auth/token-refresh";

/*
 * Tek HTTP istemcisi — web sitesindeki lib/api.js'in telefon karşılığı.
 *
 * Farklar:
 *  - Erişim jetonu bellekte, yenileme jetonu cihazın güvenli deposunda
 *    (tarayıcıdaki HttpOnly çerezin yerine).
 *  - Misafir sepet kimliği çerezle değil X-Sepet başlığıyla taşınıyor;
 *    sunucu yeni sepet açınca kimliği aynı başlıkla geri veriyor.
 */
export class ApiError extends Error {
  durum: number;
  kod?: string;
  /** Sunucunun hata ayrıntısı (ör. { reason: "auth_request_expired" }). */
  ayrinti?: Record<string, unknown>;
  constructor(mesaj: string, durum: number, kod?: string, ayrinti?: Record<string, unknown>) {
    super(mesaj);
    this.name = "ApiHatasi";
    this.durum = durum;
    this.kod = kod;
    this.ayrinti = ayrinti;
  }
}

/**
 * "Bulunamadı" ile "yüklenemedi" ayrılır: 404 (ve adresteki kimlik biçimi bozuksa
 * sunucunun verdiği 400/422) kaynağın olmadığı anlamına gelir; ağ kopması ya da
 * sunucu hatası geçicidir ve "Tekrar dene" ile çözülür.
 */
export const isNotFound = (e: unknown) => e instanceof ApiError && [400, 404, 422].includes(e.durum);

/** Yanıt gelmezse ekran sonsuza kadar "yükleniyor" kalmasın. */
const ZAMAN_ASIMI_MS = 20_000;
const YUKLEME_ZAMAN_ASIMI_MS = 90_000;

let erisim: string | null = null;
let sepetKimligi: string | null = null;
let yenileyici: (() => Promise<RefreshResult>) | null = null;
let oturumDustu: () => void = () => {};

export const setAccessToken = (jeton: string | null) => {
  erisim = jeton;
};
/** Korumalı dosyayı (talep eki) görsel bileşeninde göstermek için. */
export const getAccessToken = () => erisim;
export const bindRefresher = (fn: () => Promise<RefreshResult>, dustu: () => void) => {
  yenileyici = fn;
  oturumDustu = dustu;
};

export async function loadGuestCartId() {
  sepetKimligi = await settingsStore.get(STORAGE_KEYS.sepet);
}
export async function clearGuestCartId() {
  sepetKimligi = null;
  await settingsStore.del(STORAGE_KEYS.sepet);
}

/** Yoldaki ".." parçası (yazılışı ne olursa olsun) isteği başka bir uca götürürdü. */
const UST_KLASOR = /(^|[/\\])(\.|%2e){2}([/\\]|$)/i;

/** Sunucunun (REST ve OAuth) hata gövdesi. */
type HataGovdesi = { message?: string; error_description?: string; error?: string; details?: Record<string, unknown>; requestId?: string };

type Secenek = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Ham gövde (görsel yükleme): Content-Type çağırandan gelir. */
  ham?: Blob;
  turu?: string;
  form?: Record<string, string>;
  basliklar?: Record<string, string>;
  yeniden?: boolean;
};

export async function api<T = unknown>(yol: string, secenek: Secenek = {}): Promise<T> {
  const { method = "GET", body, ham, turu, form, basliklar = {}, yeniden = false } = secenek;
  // Yalnızca göreli yol: jeton hiçbir zaman başka bir ana makineye gitmesin.
  if (!yol.startsWith("/") || yol.startsWith("//") || UST_KLASOR.test(yol.split(/[?#]/)[0] ?? "")) throw new ApiError("Geçersiz istek yolu.", 0);
  if (DEMO && !isAllowedInDemo(method, yol)) throw new ApiError(DEMO_MESAJI, 403, "demo_read_only");
  const adres = `${getServerUrl()}${yol.startsWith("/oauth") ? "" : "/api"}${yol}`;

  const headers: Record<string, string> = { Accept: "application/json", ...basliklar };
  let govde: BodyInit | undefined;
  if (form) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    govde = Object.entries(form)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join("&");
  } else if (ham) {
    headers["Content-Type"] = turu ?? "application/octet-stream";
    govde = ham;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    govde = JSON.stringify(body);
  }
  const kullanilanErisim = erisim;
  if (kullanilanErisim) headers.Authorization = `Bearer ${kullanilanErisim}`;
  else if (sepetKimligi) headers["X-Sepet"] = sepetKimligi;

  const iptal = new AbortController();
  const zamanlayici = setTimeout(() => iptal.abort(), ham ? YUKLEME_ZAMAN_ASIMI_MS : ZAMAN_ASIMI_MS);
  let yanit: Response;
  let metin: string;
  try {
    yanit = await fetch(adres, { method, headers, body: govde, signal: iptal.signal });
    metin = await yanit.text();
  } catch {
    throw new ApiError(
      iptal.signal.aborted
        ? "Sunucu zamanında yanıt vermedi. Bağlantınızı kontrol edip tekrar deneyin."
        : canChangeServer()
          ? `Sunucuya ulaşılamadı (${getServerUrl()}). Bağlantınızı ya da Hesap > Sunucu adresi ayarını kontrol edin.`
          : "Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.",
      0
    );
  } finally {
    clearTimeout(zamanlayici);
  }

  const yeniSepet = yanit.headers.get("x-sepet");
  if (yeniSepet && !erisim) {
    sepetKimligi = yeniSepet;
    void settingsStore.set(STORAGE_KEYS.sepet, yeniSepet);
  }

  /*
   * 401: sunucu isteği işlemeden reddetti, bir kez yeniden göndermek güvenli.
   * Başka bir istek jetonu çoktan yenilemişse yeniden yenilenmez.
   */
  if (yanit.status === 401 && kullanilanErisim && !yeniden && yenileyici && !yol.startsWith("/oauth")) {
    if (erisim && erisim !== kullanilanErisim) return api<T>(yol, { ...secenek, yeniden: true });
    const sonuc = await yenileyici();
    if (sonuc.tur === "tamam") return api<T>(yol, { ...secenek, yeniden: true });
    if (sonuc.tur === "gecici") throw new ApiError("Oturum yenilenemedi. Bağlantınızı kontrol edip tekrar deneyin.", 0);
    oturumDustu();
  }

  let veri: unknown = null;
  try {
    veri = metin ? (JSON.parse(metin) as unknown) : null;
  } catch {
    veri = null;
  }

  if (!yanit.ok) {
    const hata = (veri ?? {}) as HataGovdesi;
    const mesaj = hata.message || hata.error_description || `İstek başarısız (${yanit.status}).`;
    // Sunucu hatasında istek numarası gösterilir: kullanıcı bildirince sunucu kayıtlarında bulunabilsin.
    const istekNo = yanit.status >= 500 ? hata.requestId || yanit.headers.get("x-request-id") : null;
    throw new ApiError(istekNo ? `${mesaj} (İstek no: ${istekNo})` : mesaj, yanit.status, hata.error, hata.details);
  }
  return veri as T;
}

api.get = <T = unknown>(yol: string, basliklar?: Record<string, string>) => api<T>(yol, { basliklar });
api.post = <T = unknown>(yol: string, body: unknown = {}) => api<T>(yol, { method: "POST", body });
api.put = <T = unknown>(yol: string, body: unknown = {}) => api<T>(yol, { method: "PUT", body });
api.patch = <T = unknown>(yol: string, body: unknown = {}) => api<T>(yol, { method: "PATCH", body });
api.delete = <T = unknown>(yol: string) => api<T>(yol, { method: "DELETE" });

/** Sorgu dizesi; boş değerler atlanır. */
export function queryString(degerler: Record<string, string | number | null | undefined>) {
  const parca = Object.entries(degerler)
    .filter(([, v]) => v !== null && v !== undefined && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  return parca.length ? `?${parca.join("&")}` : "";
}
