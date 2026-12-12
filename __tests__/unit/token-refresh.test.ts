import { createRefreshCoordinator, type NewTokens, type RefreshDependencies } from "@/features/auth/token-refresh";

function kur(yenile: (jeton: string) => Promise<NewTokens>, saklanan: string | null = "eski") {
  const depo = { jeton: saklanan };
  const b = {
    oku: jest.fn(async () => depo.jeton),
    yaz: jest.fn(async (j: string) => {
      depo.jeton = j;
    }),
    sil: jest.fn(async () => {
      depo.jeton = null;
    }),
    yenile: jest.fn(yenile),
    iptalEt: jest.fn(async () => {}),
    erisimAyarla: jest.fn()
  } satisfies RefreshDependencies;
  return { depo, b, k: createRefreshCoordinator(b) };
}

const yeni = { access_token: "a1", refresh_token: "r1" };
const hata = (durum: number) => Object.assign(new Error("x"), { durum });

/** Elle çözülen söz: yanıt "yoldayken" olanları denemek için. */
function ertelenmis<T>() {
  let coz!: (v: T) => void;
  const soz = new Promise<T>((r) => (coz = r));
  return { soz, coz };
}

describe("yenileme koordinatörü", () => {
  it("aynı anda gelen çağrılar tek istek atar (döndürülen jeton iki kez harcanmaz)", async () => {
    const { b, k, depo } = kur(async () => yeni);
    const sonuclar = await Promise.all([k.yenile(), k.yenile(), k.yenile()]);
    expect(b.yenile).toHaveBeenCalledTimes(1);
    expect(sonuclar).toEqual(Array(3).fill({ tur: "tamam", erisim: "a1" }));
    expect(depo.jeton).toBe("r1");
  });

  it("biten yenilemeden sonra yenisi yeni jetonu kullanır", async () => {
    const { b, k } = kur(async () => yeni);
    await k.yenile();
    await k.yenile();
    expect(b.yenile.mock.calls).toEqual([["eski"], ["r1"]]);
  });

  it.each([0, 429, 500, 503])("durum %i geçicidir: jeton silinmez", async (durum) => {
    const { b, k, depo } = kur(async () => {
      throw hata(durum);
    });
    await expect(k.yenile()).resolves.toEqual({ tur: "gecici" });
    expect(b.sil).not.toHaveBeenCalled();
    expect(depo.jeton).toBe("eski");
  });

  it.each([400, 401, 403])("durum %i kesin reddir: jeton silinir", async (durum) => {
    const { k, depo } = kur(async () => {
      throw hata(durum);
    });
    await expect(k.yenile()).resolves.toEqual({ tur: "dustu" });
    expect(depo.jeton).toBeNull();
  });

  it("jeton yoksa istek atmaz", async () => {
    const { b, k } = kur(async () => yeni, null);
    await expect(k.yenile()).resolves.toEqual({ tur: "dustu" });
    expect(b.yenile).not.toHaveBeenCalled();
  });

  it("yenileme sürerken çıkış yapılırsa gelen jeton saklanmaz, iptal edilir", async () => {
    const yanit = ertelenmis<NewTokens>();
    const { b, k } = kur(() => yanit.soz);
    const soz = k.yenile();
    await Promise.resolve();
    k.gecersizKil();
    yanit.coz(yeni);
    await expect(soz).resolves.toEqual({ tur: "gecici" });
    expect(b.yaz).not.toHaveBeenCalled();
    expect(b.erisimAyarla).not.toHaveBeenCalled();
    expect(b.iptalEt).toHaveBeenCalledWith("r1");
  });

  it("yeni jeton yazılamazsa harcanmış eski jeton silinir", async () => {
    const { b, k, depo } = kur(async () => yeni);
    b.yaz.mockRejectedValueOnce(new Error("depo dolu"));
    await expect(k.yenile()).resolves.toEqual({ tur: "tamam", erisim: "a1" });
    expect(depo.jeton).toBeNull();
  });

  it("depo okunamazsa geçici sayılır", async () => {
    const { b, k } = kur(async () => yeni);
    b.oku.mockRejectedValueOnce(new Error("keystore"));
    await expect(k.yenile()).resolves.toEqual({ tur: "gecici" });
  });
});
