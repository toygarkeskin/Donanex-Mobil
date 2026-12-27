import { OAUTH_REDIRECT_URI, readAuthorizationCode, queryParam } from "@/features/auth/oauth";
import { parsePairingToken } from "@/features/auth/pairing-qr";
import { webPathToRoute } from "@/lib/page-content";

// Ağ ve depo bu testlerin konusu değil.
jest.mock("@/lib/api", () => ({ api: jest.fn() }));

describe("OAuth dönüş adresi", () => {
  it("state tutarsa kodu verir", () => {
    expect(readAuthorizationCode(`${OAUTH_REDIRECT_URI}?code=abc&state=s1`, "s1")).toBe("abc");
  });

  it("state tutmazsa ya da yoksa reddeder", () => {
    expect(() => readAuthorizationCode(`${OAUTH_REDIRECT_URI}?code=abc&state=baska`, "s1")).toThrow("doğrulanamadı");
    expect(() => readAuthorizationCode(`${OAUTH_REDIRECT_URI}?code=abc`, "s1")).toThrow("doğrulanamadı");
  });

  it("kod yoksa hata verir", () => {
    expect(() => readAuthorizationCode(`${OAUTH_REDIRECT_URI}?state=s1&error=access_denied`, "s1")).toThrow("kodu vermedi");
  });

  it("parametreyi çözer", () => {
    expect(queryParam("x://y?a=1&b=iki+%C3%BC", "b")).toBe("iki ü");
    expect(queryParam("x://y?ab=1", "b")).toBeNull();
  });
});

describe("QR belirteci", () => {
  const t = "a".repeat(64);

  it("yalnızca /eslestir#t=<64 hane> biçimini kabul eder", () => {
    expect(parsePairingToken(`https://donanex.test/eslestir#t=${t}`)).toBe(t);
    expect(parsePairingToken(`https://donanex.test/baska#t=${t}`)).toBeNull();
    expect(parsePairingToken(`https://donanex.test/eslestir?t=${t}`)).toBeNull();
    expect(parsePairingToken(`https://donanex.test/eslestir#t=${t}ff`)).toBeNull();
    expect(parsePairingToken("merhaba")).toBeNull();
  });
});

describe("bildirim bağlantısı", () => {
  it("web yolunu uygulama ekranına çevirir", () => {
    expect(webPathToRoute("/urunler/magaza/urun")).toBe("/urun/magaza/urun");
    expect(webPathToRoute("/markalar/x")).toBe("/marka/x");
    expect(webPathToRoute("/sayfa/kis-kampanyasi")).toBe("/bilgi/kis-kampanyasi");
  });

  it("ürün listesi süzgeçlerini uygulamadaki adlarına çevirir, bilinmeyeni atar", () => {
    expect(webPathToRoute("/urunler")).toBe("/urunler");
    expect(webPathToRoute("/urunler?kategori=mouse#liste")).toBe("/urunler?kategori=mouse");
    expect(webPathToRoute("/urunler?ara=oyuncu+mouse&sirala=price_asc")).toBe("/urunler?q=oyuncu+mouse&siralama=price_asc");
    expect(webPathToRoute("/urunler?magaza=a&marka=b,c&min=1&max=2&stokta=true")).toBe(
      "/urunler?magaza=a&marka=b,c&min=1&max=2&stokta=true",
    );
    expect(webPathToRoute("/urunler?sayfa=3&an=1&constructor=x&marka=")).toBe("/urunler");
  });

  it("dış adresi ve bilinmeyen yolu açmaz", () => {
    expect(webPathToRoute("https://kotu.com")).toBeNull();
    expect(webPathToRoute("//kotu.com")).toBeNull();
    expect(webPathToRoute("/yonetim")).toBeNull();
    expect(webPathToRoute(null)).toBeNull();
  });
});
