/**
 * Ürünler sekmesi açık kalır: aynı adrese yeniden gidilince parametreler
 * değişmediği için seçim uygulanmazdı. `an` her dokunuşu ayrı istek yapar.
 */
export function freshProductListRoute(yol: string): string {
  if (!/^\/urunler(\?|$)/.test(yol)) return yol;
  return `${yol}${yol.includes("?") ? "&" : "?"}an=${Date.now()}`;
}

/**
 * Ürün listesinin adresteki süzgeçleri; olmayan süzgeç boş metindir.
 * Yinelenen ad (?marka=a&marka=b) sunucunun beklediği virgüllü listeye döner.
 */
export function readProductListFilters(params: Record<string, string | string[] | undefined>) {
  const oku = (ad: string) => String(params[ad] ?? "").trim();
  return {
    q: oku("q"),
    kategori: oku("kategori"),
    siralama: oku("siralama") || "newest",
    /** Ekranda seçilmez, yalnızca bağlantıyla gelir. */
    ek: {
      magaza: oku("magaza"),
      marka: oku("marka"),
      min: oku("min"),
      max: oku("max"),
      stokta: oku("stokta") === "true" ? "true" : ""
    }
  };
}
