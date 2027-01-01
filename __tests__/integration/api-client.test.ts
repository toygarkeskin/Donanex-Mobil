import { api, ApiError, setAccessToken, clearGuestCartId, queryString, bindRefresher } from "@/lib/api";
import type { RefreshResult } from "@/features/auth/token-refresh";

let mockAdresDegisir = false;
jest.mock("@/lib/server", () => ({ getServerUrl: () => "https://ornek.test", canChangeServer: () => mockAdresDegisir }));
jest.mock("@/lib/storage", () => ({
  STORAGE_KEYS: { sepet: "s" },
  settingsStore: { get: jest.fn(async () => null), set: jest.fn(async () => {}), del: jest.fn(async () => {}) }
}));

const fetchSahte = jest.fn();
const yanit = (durum: number, govde: unknown = {}, basliklar: Record<string, string> = {}) => ({
  ok: durum >= 200 && durum < 300,
  status: durum,
  headers: { get: (ad: string) => basliklar[ad] ?? null },
  text: async () => JSON.stringify(govde)
});
const istekBasliklari = (no: number) => fetchSahte.mock.calls[no][1].headers as Record<string, string>;

const yenile = jest.fn<Promise<RefreshResult>, []>();
const dustu = jest.fn();

beforeEach(async () => {
  globalThis.fetch = fetchSahte as unknown as typeof fetch;
  fetchSahte.mockReset();
  yenile.mockReset();
  dustu.mockReset();
  setAccessToken(null);
  await clearGuestCartId();
  bindRefresher(yenile, dustu);
});

describe("api istemcisi", () => {
  it("sunucu hatasında istek numarasını mesaja ekler", async () => {
    fetchSahte.mockResolvedValueOnce(yanit(500, { message: "Hata oluştu.", requestId: "r-1" }));
    await expect(api.get("/me")).rejects.toThrow("Hata oluştu. (İstek no: r-1)");
    fetchSahte.mockResolvedValueOnce(yanit(502, {}, { "x-request-id": "r-2" }));
    await expect(api.get("/me")).rejects.toThrow("(İstek no: r-2)");
  });

  it("kullanıcı hatasında istek numarası göstermez", async () => {
    fetchSahte.mockResolvedValue(yanit(422, { message: "Eksik alan." }, { "x-request-id": "r-3" }));
    await expect(api.get("/me")).rejects.toMatchObject({ message: "Eksik alan." });
  });

  it.each([
    "https://kotu.com/x",
    "//kotu.com/x",
    "me",
    "/orders/../me/sessions/revoke-others?x=/payment",
    "/orders/%2E./me",
    "/brands/..",
  ])("%s yolu reddedilir, istek atılmaz", async (yol) => {
    setAccessToken("gizli");
    await expect(api.get(yol)).rejects.toThrow("Geçersiz istek yolu");
    expect(fetchSahte).not.toHaveBeenCalled();
  });

  it("adında ve sorgusunda nokta geçen yolu reddetmez", async () => {
    fetchSahte.mockResolvedValue(yanit(200, {}));
    await api.get("/products/a..b/c?q=../x");
    expect(fetchSahte).toHaveBeenCalledTimes(1);
  });

  it("sunucu adresini yalnızca değiştirilebildiği sürümde gösterir", async () => {
    fetchSahte.mockRejectedValue(new TypeError("Network request failed"));
    mockAdresDegisir = false;
    await expect(api.get("/me")).rejects.toThrow("Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.");
    mockAdresDegisir = true;
    await expect(api.get("/me")).rejects.toThrow("Hesap > Sunucu adresi");
  });

  it("göreli yolu sunucuya ve jetonla gönderir", async () => {
    setAccessToken("a1");
    fetchSahte.mockResolvedValue(yanit(200, { ok: true }));
    await api.get("/me");
    expect(fetchSahte.mock.calls[0][0]).toBe("https://ornek.test/api/me");
    expect(istekBasliklari(0).Authorization).toBe("Bearer a1");
  });

  it("misafirin sepet kimliğini saklayıp sonraki istekte gönderir", async () => {
    fetchSahte.mockResolvedValue(yanit(200, {}, { "x-sepet": "kimlik" }));
    await api.get("/cart");
    await api.get("/cart");
    expect(istekBasliklari(1)["X-Sepet"]).toBe("kimlik");
  });

  it("401'de bir kez yenileyip yeni jetonla tekrarlar", async () => {
    setAccessToken("eski");
    fetchSahte.mockResolvedValueOnce(yanit(401)).mockResolvedValueOnce(yanit(200, { id: 1 }));
    yenile.mockImplementation(async () => {
      setAccessToken("yeni");
      return { tur: "tamam", erisim: "yeni" };
    });
    await expect(api.get("/me")).resolves.toEqual({ id: 1 });
    expect(istekBasliklari(1).Authorization).toBe("Bearer yeni");
  });

  it("tekrar da 401 ise döngüye girmez", async () => {
    setAccessToken("eski");
    fetchSahte.mockResolvedValue(yanit(401));
    yenile.mockResolvedValue({ tur: "tamam", erisim: "eski" });
    await expect(api.get("/me")).rejects.toMatchObject({ durum: 401 });
    expect(fetchSahte).toHaveBeenCalledTimes(2);
    expect(yenile).toHaveBeenCalledTimes(1);
  });

  it("yenileme geçici olarak başarısızsa oturumu düşürmez", async () => {
    setAccessToken("eski");
    fetchSahte.mockResolvedValue(yanit(401));
    yenile.mockResolvedValue({ tur: "gecici" });
    await expect(api.get("/me")).rejects.toMatchObject({ durum: 0 });
    expect(dustu).not.toHaveBeenCalled();
  });

  it("sunucu yenilemeyi reddederse oturumu düşürür", async () => {
    setAccessToken("eski");
    fetchSahte.mockResolvedValue(yanit(401));
    yenile.mockResolvedValue({ tur: "dustu" });
    await expect(api.get("/me")).rejects.toMatchObject({ durum: 401 });
    expect(dustu).toHaveBeenCalledTimes(1);
  });

  it("5xx yanıtını tekrar göndermez, sunucu mesajını iletir", async () => {
    fetchSahte.mockResolvedValue(yanit(503, { message: "bakımda", error: "unavailable" }));
    await expect(api.post("/orders", {})).rejects.toEqual(expect.any(ApiError));
    expect(fetchSahte).toHaveBeenCalledTimes(1);
  });

  it("yanıt gelmezse zaman aşımıyla biter", async () => {
    jest.useFakeTimers();
    fetchSahte.mockImplementation(
      (_adres: string, secenek: RequestInit) =>
        new Promise((_coz, reddet) => secenek.signal!.addEventListener("abort", () => reddet(new Error("abort"))))
    );
    const soz = expect(api.get("/products")).rejects.toThrow("zamanında yanıt vermedi");
    await jest.advanceTimersByTimeAsync(20_000);
    await soz;
    jest.useRealTimers();
  });

  it("sorgu boş değerleri atlar ve kaçırır", () => {
    expect(queryString({ q: "a&b", c: null, d: "", p: 2 })).toBe("?q=a%26b&p=2");
    expect(queryString({})).toBe("");
  });
});
