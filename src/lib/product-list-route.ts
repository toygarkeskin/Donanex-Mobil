/**
 * Ürünler sekmesi açık kalır: aynı adrese yeniden gidilince parametreler
 * değişmediği için seçim uygulanmazdı. `an` her dokunuşu ayrı istek yapar.
 */
export function freshProductListRoute(yol: string): string {
  if (!/^\/urunler(\?|$)/.test(yol)) return yol;
  return `${yol}${yol.includes("?") ? "&" : "?"}an=${Date.now()}`;
}
