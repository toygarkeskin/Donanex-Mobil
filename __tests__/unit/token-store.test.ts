import { cleanUpAfterReinstall, readRefreshToken, deleteRefreshToken, writeRefreshToken } from "@/features/auth/token-store";

jest.mock("@/lib/storage", () => {
  const harita = new Map<string, string>();
  const depo = {
    get: async (k: string) => harita.get(k) ?? null,
    set: async (k: string, v: string) => void harita.set(k, v),
    del: async (k: string) => void harita.delete(k)
  };
  return { STORAGE_KEYS: { yenileme: "y", kurulum: "k" }, secureStore: depo, settingsStore: depo, harita };
});
const { harita } = jest.requireMock("@/lib/storage") as { harita: Map<string, string> };

beforeEach(() => harita.clear());

describe("jeton deposu", () => {
  it("jetonu yalnızca onu veren sunucuya verir", async () => {
    await writeRefreshToken("https://a.test", "r1");
    await expect(readRefreshToken("https://a.test")).resolves.toBe("r1");
    await expect(readRefreshToken("https://kotu.test")).resolves.toBeNull();
    // Asıl sunucuya dönülünce oturum durur.
    await expect(readRefreshToken("https://a.test")).resolves.toBe("r1");
  });

  it("sunucusu bilinmeyen eski biçimdeki kaydı siler", async () => {
    harita.set("y", "duz-jeton");
    await expect(readRefreshToken("https://a.test")).resolves.toBeNull();
    expect(harita.has("y")).toBe(false);
  });

  it("depo okunamazsa kaydı silmez", async () => {
    await writeRefreshToken("https://a.test", "r1");
    const { secureStore: gizli } = jest.requireMock("@/lib/storage") as { secureStore: { get: (k: string) => Promise<string | null> } };
    const okuma = jest.spyOn(gizli, "get").mockRejectedValueOnce(new Error("kilitli"));
    await expect(readRefreshToken("https://a.test")).rejects.toThrow("kilitli");
    okuma.mockRestore();
    await expect(readRefreshToken("https://a.test")).resolves.toBe("r1");
  });

  it("siler", async () => {
    await writeRefreshToken("https://a.test", "r1");
    await deleteRefreshToken();
    await expect(readRefreshToken("https://a.test")).resolves.toBeNull();
  });

  it("ilk kurulumda kalan jetonu bir kez temizler", async () => {
    await writeRefreshToken("https://a.test", "onceki-kurulumdan");
    await cleanUpAfterReinstall();
    await expect(readRefreshToken("https://a.test")).resolves.toBeNull();
    await writeRefreshToken("https://a.test", "r2");
    await cleanUpAfterReinstall();
    await expect(readRefreshToken("https://a.test")).resolves.toBe("r2");
  });
});
