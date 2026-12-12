import { para, sayi, tarih } from "@/lib/bicim";
import { birlestir } from "@/lib/birlestir";
import { siraliCalistirici } from "@/lib/sira";

describe("sıralı çalıştırıcı", () => {
  it("işleri çağrılma sırasıyla bitirir: yavaş eski yanıt yeninin üstüne yazamaz", async () => {
    const calistir = siraliCalistirici();
    const sira: string[] = [];
    const is = (ad: string, ms: number) => () =>
      new Promise<void>((coz) => setTimeout(() => coz(void sira.push(ad)), ms));
    await Promise.all([calistir(is("yavas", 20)), calistir(is("hizli", 0))]);
    expect(sira).toEqual(["yavas", "hizli"]);
  });

  it("hata veren iş sıradakini engellemez", async () => {
    const calistir = siraliCalistirici();
    const ilk = calistir(async () => {
      throw new Error("x");
    });
    const ikinci = calistir(async () => 2);
    await expect(ilk).rejects.toThrow("x");
    await expect(ikinci).resolves.toBe(2);
  });
});

describe("sayfa birleştirme", () => {
  it("yinelenen kimliği eklemez", () => {
    expect(birlestir([{ id: "1" }, { id: "2" }], [{ id: "2" }, { id: "3" }]).map((o) => o.id)).toEqual(["1", "2", "3"]);
  });
});

describe("biçimlendirme", () => {
  it("parayı kuruştan Türkçe yazar", () => {
    expect(para({ cents: 8049700 })).toBe("₺80.497,00");
    expect(para(5)).toBe("₺0,05");
    expect(para(-150)).toBe("-₺1,50");
    expect(para(null)).toBe("—");
  });

  it("sayıyı ve geçersiz tarihi yazar", () => {
    expect(sayi(1234.5)).toBe("1.234,5");
    expect(tarih("bozuk")).toBe("—");
  });
});
