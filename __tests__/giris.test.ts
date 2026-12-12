import { DONUS, koduAl, parametre } from "@/lib/giris";
import { belirtecAl } from "@/lib/qr";
import { webYolunuEkranaCevir } from "@/lib/sayfaMetni";

// Ağ ve depo bu testlerin konusu değil.
jest.mock("@/lib/api", () => ({ api: jest.fn() }));

describe("OAuth dönüş adresi", () => {
  it("state tutarsa kodu verir", () => {
    expect(koduAl(`${DONUS}?code=abc&state=s1`, "s1")).toBe("abc");
  });

  it("state tutmazsa ya da yoksa reddeder", () => {
    expect(() => koduAl(`${DONUS}?code=abc&state=baska`, "s1")).toThrow("doğrulanamadı");
    expect(() => koduAl(`${DONUS}?code=abc`, "s1")).toThrow("doğrulanamadı");
  });

  it("kod yoksa hata verir", () => {
    expect(() => koduAl(`${DONUS}?state=s1&error=access_denied`, "s1")).toThrow("kodu vermedi");
  });

  it("parametreyi çözer", () => {
    expect(parametre("x://y?a=1&b=iki+%C3%BC", "b")).toBe("iki ü");
    expect(parametre("x://y?ab=1", "b")).toBeNull();
  });
});

describe("QR belirteci", () => {
  const t = "a".repeat(64);

  it("yalnızca /eslestir#t=<64 hane> biçimini kabul eder", () => {
    expect(belirtecAl(`https://donanex.test/eslestir#t=${t}`)).toBe(t);
    expect(belirtecAl(`https://donanex.test/baska#t=${t}`)).toBeNull();
    expect(belirtecAl(`https://donanex.test/eslestir?t=${t}`)).toBeNull();
    expect(belirtecAl(`https://donanex.test/eslestir#t=${t}ff`)).toBeNull();
    expect(belirtecAl("merhaba")).toBeNull();
  });
});

describe("bildirim bağlantısı", () => {
  it("web yolunu uygulama ekranına çevirir", () => {
    expect(webYolunuEkranaCevir("/urunler/magaza/urun")).toBe("/urun/magaza/urun");
    expect(webYolunuEkranaCevir("/markalar/x")).toBe("/marka/x");
  });

  it("dış adresi ve bilinmeyen yolu açmaz", () => {
    expect(webYolunuEkranaCevir("https://kotu.com")).toBeNull();
    expect(webYolunuEkranaCevir("//kotu.com")).toBeNull();
    expect(webYolunuEkranaCevir("/yonetim")).toBeNull();
    expect(webYolunuEkranaCevir(null)).toBeNull();
  });
});
