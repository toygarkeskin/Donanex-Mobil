import { formatMoney, formatNumber, formatDate } from "@/lib/format";
import { mergeById } from "@/lib/merge-by-id";
import { createSerialQueue } from "@/lib/serial-queue";

describe("sıralı çalıştırıcı", () => {
  it("işleri çağrılma sırasıyla bitirir: yavaş eski yanıt yeninin üstüne yazamaz", async () => {
    const calistir = createSerialQueue();
    const sira: string[] = [];
    const is = (ad: string, ms: number) => () =>
      new Promise<void>((coz) => setTimeout(() => coz(void sira.push(ad)), ms));
    await Promise.all([calistir(is("yavas", 20)), calistir(is("hizli", 0))]);
    expect(sira).toEqual(["yavas", "hizli"]);
  });

  it("hata veren iş sıradakini engellemez", async () => {
    const calistir = createSerialQueue();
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
    expect(mergeById([{ id: "1" }, { id: "2" }], [{ id: "2" }, { id: "3" }]).map((o) => o.id)).toEqual(["1", "2", "3"]);
  });
});

describe("biçimlendirme", () => {
  it("parayı kuruştan Türkçe yazar", () => {
    expect(formatMoney({ cents: 8049700 })).toBe("₺80.497,00");
    expect(formatMoney(5)).toBe("₺0,05");
    expect(formatMoney(-150)).toBe("-₺1,50");
    expect(formatMoney(null)).toBe("—");
  });

  it("sayıyı ve geçersiz tarihi yazar", () => {
    expect(formatNumber(1234.5)).toBe("1.234,5");
    expect(formatDate("bozuk")).toBe("—");
  });
});
