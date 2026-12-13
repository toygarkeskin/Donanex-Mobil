/*
 * Sunucu adresi doğrulaması. Adres değiştirmek güvenlik açısından hassas:
 * parola, kod ve jetonlar o adrese gider. Bu yüzden yalnızca "şema + ana
 * makine + port" kabul edilir ve şifresiz http sadece yerel ağda açıktır.
 *
 * React Native'in URL sınıfı eksik olduğu için ayrıştırma elle yapılıyor.
 */
const BICIM = /^(https?):\/\/([^/?#@\s\\]+)\/*$/i;
const MAKINE = /^(\[[0-9a-f:.]+\]|[a-z0-9_](?:[a-z0-9_.-]*[a-z0-9_])?)(?::(\d{1,5}))?$/i;

/** Aynı ağdaki / aynı bilgisayardaki adres mi (http'ye izin verilen küme). */
export function isLocalHost(makine: string): boolean {
  const m = makine.toLowerCase();
  if (m === "localhost" || m === "[::1]" || /\.(local|localhost|test)$/.test(m)) return true;
  const ip = m.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ip) return false;
  const [a, b] = [Number(ip[1]), Number(ip[2])];
  if (ip.slice(1).some((p) => Number(p) > 255)) return false;
  return a === 127 || a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
}

/** Geçerliyse normalleştirilmiş kök adresi döndürür ("https://ornek.com"), değilse hata atar. */
export function resolveServerUrl(girdi: string): string {
  const eslesme = girdi.trim().match(BICIM);
  if (!eslesme) {
    throw new Error("Adres http:// ya da https:// ile başlamalı; yol, sorgu ve kullanıcı bilgisi içermemeli.");
  }
  const sema = eslesme[1].toLowerCase();
  const parca = eslesme[2].match(MAKINE);
  if (!parca) throw new Error("Sunucu adresi geçersiz.");
  const makine = parca[1].toLowerCase();
  const port = parca[2] === undefined ? null : Number(parca[2]);
  if (port !== null && (port < 1 || port > 65535)) throw new Error("Port 1 ile 65535 arasında olmalı.");
  if (sema === "http" && !isLocalHost(makine)) {
    throw new Error("Şifresiz http yalnızca yerel ağ adreslerinde kullanılabilir; internetteki sunucu için https:// yazın.");
  }
  const varsayilanPort = sema === "https" ? 443 : 80;
  return `${sema}://${makine}${port !== null && port !== varsayilanPort ? `:${port}` : ""}`;
}

/** Ödeme sayfası: https, ya da yerel geliştirmede bağlı olunan sunucunun kendisi. */
export function isSafePaymentUrl(adres: string, sunucuAdresi: string): boolean {
  if (/^https:\/\/[^/\s@\\]+(\/|$|\?|#)/i.test(adres)) return true;
  return adres === sunucuAdresi || adres.startsWith(`${sunucuAdresi}/`);
}
