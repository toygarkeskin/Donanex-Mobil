/**
 * Sonraki sayfayı ekler. Araya yeni kayıt girince sunucu aynı satırı iki
 * sayfada verebilir; yinelenen kimlik listede iki kez görünmesin.
 */
export function mergeById<T extends { id: string }>(onceki: T[], yeni: T[]): T[] {
  const var_ = new Set(onceki.map((o) => o.id));
  return [...onceki, ...yeni.filter((o) => !var_.has(o.id))];
}
