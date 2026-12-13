import { resolveServerUrl, isSafePaymentUrl, isLocalHost } from "@/lib/server-url";

describe("sunucu adresi", () => {
  it.each([
    ["https://ornek.trycloudflare.com/", "https://ornek.trycloudflare.com"],
    ["  HTTPS://Ornek.com:443 ", "https://ornek.com"],
    ["http://192.168.1.20:8090", "http://192.168.1.20:8090"],
    ["http://10.0.2.2:8090", "http://10.0.2.2:8090"],
    ["http://localhost:8090", "http://localhost:8090"],
    ["http://[::1]:8090", "http://[::1]:8090"]
  ])("%s kabul edilir", (girdi, beklenen) => {
    expect(resolveServerUrl(girdi)).toBe(beklenen);
  });

  it.each([
    "ornek.com",
    "ftp://ornek.com",
    "http://ornek.com",
    "http://8.8.8.8",
    "http://172.32.0.1",
    "http://192.168.1.1.ornek.com",
    "https://kullanici:parola@ornek.com",
    "https://ornek.com@kotu.com",
    "https://ornek.com/api",
    "https://ornek.com?x=1",
    "https://ornek.com#t",
    "https://ornek.com\\@kotu.com",
    "https://ornek .com",
    "https://ornek.com:0",
    "https://ornek.com:70000",
    "https://",
    ""
  ])("%s reddedilir", (girdi) => {
    expect(() => resolveServerUrl(girdi)).toThrow();
  });

  it("yalnızca özel ağ aralıklarını yerel sayar", () => {
    expect(isLocalHost("172.16.0.1")).toBe(true);
    expect(isLocalHost("172.31.255.255")).toBe(true);
    expect(isLocalHost("172.15.0.1")).toBe(false);
    expect(isLocalHost("999.168.0.1")).toBe(false);
    expect(isLocalHost("bilgisayar.local")).toBe(true);
    expect(isLocalHost("localhost.kotu.com")).toBe(false);
  });
});

describe("ödeme sayfası adresi", () => {
  const sunucu = "http://192.168.1.20:8090";

  it("https ya da bağlı sunucunun kendisi olabilir", () => {
    expect(isSafePaymentUrl("https://sandbox-cpp.iyzipay.com/?token=1", sunucu)).toBe(true);
    expect(isSafePaymentUrl(`${sunucu}/odeme/abc`, sunucu)).toBe(true);
  });

  it.each(["http://kotu.com/odeme", "javascript:alert(1)", "intent://x", "http://192.168.1.20:8090.kotu.com/", "https://a@b.com/"])(
    "%s reddedilir",
    (adres) => {
      expect(isSafePaymentUrl(adres, sunucu)).toBe(false);
    }
  );
});
