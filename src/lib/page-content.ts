import type { InfoSection } from "@/content/info-pages";

/*
 * Panelden yazılan bilgi sayfası metni -> bölüm yapısı (web'deki
 * frontend/src/lib/sayfaMetni.js ile aynı kural). Biçim düz yazıdır:
 * boş satır paragrafı ayırır, "## " ara başlık açar, "- " madde listesidir.
 */
export function parsePageContent(metin: unknown): InfoSection[] {
  const bolumler: { baslik: string; paragraflar: string[]; liste: string[] }[] =
    [];
  let bolum: (typeof bolumler)[number] | null = null;
  let paragraf: string[] = [];
  const yeni = (baslik = "") => {
    bolum = { baslik, paragraflar: [], liste: [] };
    bolumler.push(bolum);
  };
  const paragrafiKapat = () => {
    if (!paragraf.length) return;
    if (!bolum) yeni();
    bolum!.paragraflar.push(paragraf.join(" "));
    paragraf = [];
  };
  for (const satir of String(metin ?? "")
    .replace(/\r\n/g, "\n")
    .split("\n")) {
    const s = satir.trim();
    if (!s) paragrafiKapat();
    else if (s.startsWith("## ")) {
      paragrafiKapat();
      yeni(s.slice(3).trim());
    } else if (s.startsWith("- ")) {
      paragrafiKapat();
      if (!bolum) yeni();
      bolum!.liste.push(s.slice(2).trim());
    } else paragraf.push(s);
  }
  paragrafiKapat();
  return bolumler.map((b) => ({
    baslik: b.baslik,
    paragraflar: b.paragraflar,
    liste: b.liste.length ? b.liste : undefined,
  }));
}

/**
 * Web'deki ürün listesi süzgeçlerinin uygulamadaki adı. Uygulamada `ara` arama
 * kutusunu açar, aranan metin `q` ile gider. Burada olmayan ad (ör. `sayfa`) atılır.
 */
const SUZGEC_ADLARI = new Map([
  ["ara", "q"],
  ["kategori", "kategori"],
  ["magaza", "magaza"],
  ["marka", "marka"],
  ["min", "min"],
  ["max", "max"],
  ["stokta", "stokta"],
  ["sirala", "siralama"],
]);

/**
 * Banner bağlantısı site içi web yoludur; uygulamadaki ekran yoluna çevirilir.
 * Tanınmayan yol null döner (banner tıklanınca ürün listesine gidilir).
 */
export function webPathToRoute(
  yol: string | null | undefined,
): string | null {
  if (!yol || !yol.startsWith("/") || yol.startsWith("//")) return null;
  const [, govde, sorgu = ""] = yol.match(/^([^?#]*)(?:\?([^#]*))?/)!;
  const p = govde.replace(/\/+$/, "") || "/";
  let m: RegExpMatchArray | null;
  if (p === "/") return "/";
  if (p === "/urunler") {
    const suzgecler = sorgu.split("&").flatMap((parca) => {
      const [, ad = "", deger] = parca.match(/^([^=]*)=(.+)$/) ?? [];
      const yeniAd = SUZGEC_ADLARI.get(ad);
      return yeniAd ? [`${yeniAd}=${deger}`] : [];
    });
    return suzgecler.length ? `/urunler?${suzgecler.join("&")}` : "/urunler";
  }
  if ((m = p.match(/^\/urunler\/([^/]+)\/([^/]+)$/)))
    return `/urun/${m[1]}/${m[2]}`;
  if (p === "/magazalar") return "/magazalar";
  if ((m = p.match(/^\/magazalar\/([^/]+)$/))) return `/magaza/${m[1]}`;
  if ((m = p.match(/^\/markalar\/([^/]+)$/))) return `/marka/${m[1]}`;
  if (p === "/sepet") return "/sepet";
  if (p === "/destek" || p === "/siparis-takip") return p;
  if (
    (m = p.match(
      /^\/(hakkimizda|kvkk|gizlilik|cerez-politikasi|mesafeli-satis|iptal-iade|garanti|odeme-guvenlik|sss)$/,
    ))
  )
    return `/bilgi/${m[1]}`;
  // Panelden açılan ek sayfa.
  if ((m = p.match(/^\/sayfa\/([a-z0-9-]+)$/))) return `/bilgi/${m[1]}`;
  return null;
}
