import { ilkKurulumTemizligi, jetonOku, jetonSil, jetonYaz } from "@/lib/jetonDeposu";

jest.mock("@/lib/depo", () => {
  const harita = new Map<string, string>();
  const depo = {
    get: async (k: string) => harita.get(k) ?? null,
    set: async (k: string, v: string) => void harita.set(k, v),
    del: async (k: string) => void harita.delete(k)
  };
  return { ANAHTAR: { yenileme: "y", kurulum: "k" }, gizli: depo, ayar: depo, harita };
});
const { harita } = jest.requireMock("@/lib/depo") as { harita: Map<string, string> };

beforeEach(() => harita.clear());

describe("jeton deposu", () => {
  it("jetonu yalnızca onu veren sunucuya verir", async () => {
    await jetonYaz("https://a.test", "r1");
    await expect(jetonOku("https://a.test")).resolves.toBe("r1");
    await expect(jetonOku("https://kotu.test")).resolves.toBeNull();
    // Asıl sunucuya dönülünce oturum durur.
    await expect(jetonOku("https://a.test")).resolves.toBe("r1");
  });

  it("sunucusu bilinmeyen eski biçimdeki kaydı siler", async () => {
    harita.set("y", "duz-jeton");
    await expect(jetonOku("https://a.test")).resolves.toBeNull();
    expect(harita.has("y")).toBe(false);
  });

  it("depo okunamazsa kaydı silmez", async () => {
    await jetonYaz("https://a.test", "r1");
    const { gizli } = jest.requireMock("@/lib/depo") as { gizli: { get: (k: string) => Promise<string | null> } };
    const okuma = jest.spyOn(gizli, "get").mockRejectedValueOnce(new Error("kilitli"));
    await expect(jetonOku("https://a.test")).rejects.toThrow("kilitli");
    okuma.mockRestore();
    await expect(jetonOku("https://a.test")).resolves.toBe("r1");
  });

  it("siler", async () => {
    await jetonYaz("https://a.test", "r1");
    await jetonSil();
    await expect(jetonOku("https://a.test")).resolves.toBeNull();
  });

  it("ilk kurulumda kalan jetonu bir kez temizler", async () => {
    await jetonYaz("https://a.test", "onceki-kurulumdan");
    await ilkKurulumTemizligi();
    await expect(jetonOku("https://a.test")).resolves.toBeNull();
    await jetonYaz("https://a.test", "r2");
    await ilkKurulumTemizligi();
    await expect(jetonOku("https://a.test")).resolves.toBe("r2");
  });
});
