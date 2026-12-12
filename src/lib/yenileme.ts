/*
 * Yenileme jetonu koordinatörü.
 *
 * Sunucu döndürülen (rotating) yenileme jetonunun ikinci kullanımını hırsızlık
 * sayıp bütün zinciri kapatıyor. Bu yüzden:
 *  - aynı anda yalnızca BİR yenileme yapılır, diğerleri onun sonucunu bekler;
 *  - jeton yalnızca sunucu kesin olarak reddederse silinir; ağ kopması, zaman
 *    aşımı ya da 5xx oturumu düşürmez;
 *  - yenileme sürerken çıkış yapılmışsa gelen yeni jeton saklanmaz, iptal edilir.
 */
export interface YeniJetonlar {
  access_token: string;
  refresh_token?: string;
}

export type YenilemeSonucu =
  | { tur: "tamam"; erisim: string }
  /** Oturum yok ya da sunucu reddetti: yeniden giriş gerekir. */
  | { tur: "dustu" }
  /** Geçici sorun: jeton duruyor, sonra yeniden denenebilir. */
  | { tur: "gecici" };

export interface YenilemeBagimliliklari {
  oku(): Promise<string | null>;
  yaz(jeton: string): Promise<void>;
  sil(): Promise<void>;
  yenile(jeton: string): Promise<YeniJetonlar>;
  iptalEt(jeton: string): Promise<unknown>;
  erisimAyarla(jeton: string | null): void;
}

/** Sunucunun "bu jeton geçmiyor" dediği durum kodları (429 ve 5xx değil). */
const kesinRed = (e: unknown) => [400, 401, 403].includes((e as { durum?: number })?.durum ?? 0);

export function yenilemeKoordinatoru(b: YenilemeBagimliliklari) {
  let suren: Promise<YenilemeSonucu> | null = null;
  let nesil = 0;

  async function calistir(): Promise<YenilemeSonucu> {
    const basladigiNesil = nesil;
    let eski: string | null;
    try {
      eski = await b.oku();
    } catch {
      return { tur: "gecici" };
    }
    if (!eski) return { tur: "dustu" };

    let yeni: YeniJetonlar;
    try {
      yeni = await b.yenile(eski);
    } catch (e) {
      if (!kesinRed(e)) return { tur: "gecici" };
      if (basladigiNesil === nesil) {
        b.erisimAyarla(null);
        await b.sil();
      }
      return { tur: "dustu" };
    }

    if (basladigiNesil !== nesil) {
      if (yeni.refresh_token) await b.iptalEt(yeni.refresh_token).catch(() => {});
      // "dustu" değil: çağıran, arada açılmış yeni oturumu silmemeli.
      return { tur: "gecici" };
    }

    b.erisimAyarla(yeni.access_token);
    if (yeni.refresh_token) {
      try {
        await b.yaz(yeni.refresh_token);
      } catch {
        // Yazılamadı: depodaki eski jeton harcandı, bir daha gönderilmemeli.
        await b.sil();
      }
    }
    return { tur: "tamam", erisim: yeni.access_token };
  }

  return {
    yenile(): Promise<YenilemeSonucu> {
      suren ??= calistir().finally(() => {
        suren = null;
      });
      return suren;
    },
    /** Süren yenileme varsa bitmesini bekler (çıkıştan önce en güncel jeton için). */
    async bekle(): Promise<void> {
      await suren?.catch(() => {});
    },
    /** Oturum kapatıldı: bundan sonra dönecek eski yenilemeler yok sayılır. */
    gecersizKil(): void {
      nesil++;
    }
  };
}
