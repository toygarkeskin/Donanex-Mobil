import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { api, ApiHatasi, erisimAyarla, sepetKimligiSil, yenileyiciBagla } from "@/lib/api";
import { girisBaslat, jetonYenile, kodDegistir, koduAl, type GirisIstegi, type Jetonlar } from "@/lib/giris";
import { ilkKurulumTemizligi, jetonOku, jetonSil, jetonYaz } from "@/lib/jetonDeposu";
import { sunucu } from "@/lib/sunucu";
import { veriDosyalariniSil } from "@/lib/veriDosyasi";
import { yenilemeKoordinatoru } from "@/lib/yenileme";

export interface Kullanici {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  emailVerified?: boolean;
  /** Yetkili olduğu mağazalar (mağaza paneli web'de). */
  stores?: { id: string; slug: string; name: string }[];
}

/** Parola adımından sonra kod bekleniyor. */
export interface KodBekleniyor {
  challengeId: string;
  maskedEmail: string;
}

interface OturumDegeri {
  hazir: boolean;
  kullanici: Kullanici | null;
  /** Parola adımı. Kod gerekiyorsa onu döndürür; gerekmiyorsa (güvenilen cihaz) oturum açılır ve null döner. */
  parolaGonder(email: string, parola: string): Promise<KodBekleniyor | null>;
  /** `kurtarma`: e-posta kodu yerine tek kullanımlık kurtarma kodu. */
  kodGonder(challengeId: string, kod: string, kurtarma?: boolean): Promise<void>;
  koduYenidenGonder(challengeId: string): Promise<number>;
  kayitOl(adSoyad: string, email: string, parola: string): Promise<void>;
  cikis(): Promise<void>;
  yenile(): Promise<void>;
}

const Baglam = createContext<OturumDegeri | null>(null);

const iptalEt = (jeton: string) => api("/oauth/revoke", { method: "POST", form: { token: jeton } });

/* Modül düzeyinde: "aynı anda tek yenileme" kuralı sağlayıcı yeniden kurulsa da geçerli. */
const koordinator = yenilemeKoordinatoru({
  oku: () => jetonOku(sunucu()),
  yaz: (jeton) => jetonYaz(sunucu(), jeton),
  sil: jetonSil,
  yenile: jetonYenile,
  iptalEt,
  erisimAyarla
});

export function OturumSaglayici({ children, onDegisti }: { children: ReactNode; onDegisti?: () => void }) {
  const [hazir, setHazir] = useState(false);
  const [kullanici, setKullanici] = useState<Kullanici | null>(null);
  const istek = useRef<GirisIstegi | null>(null);
  const degisti = useRef(onDegisti);
  const girisli = useRef(false);
  useEffect(() => {
    degisti.current = onDegisti;
    girisli.current = Boolean(kullanici);
  }, [onDegisti, kullanici]);

  const temizle = useCallback(async () => {
    koordinator.gecersizKil();
    erisimAyarla(null);
    setKullanici(null);
    await jetonSil();
  }, []);

  async function jetonlariYaz(jeton: Jetonlar) {
    // Yeni giriş: yolda kalmış eski bir yenileme bunun üstüne yazamaz.
    koordinator.gecersizKil();
    erisimAyarla(jeton.access_token);
    if (jeton.refresh_token) await jetonYaz(sunucu(), jeton.refresh_token);
  }

  const kullaniciYukle = useCallback(async () => {
    try {
      setKullanici(await api.get<Kullanici>("/me"));
    } catch (e) {
      // Ağ hatası oturumu kapatmaz; yalnızca sunucu reddederse kullanıcı düşer.
      if (e instanceof ApiHatasi && (e.durum === 401 || e.durum === 403)) setKullanici(null);
    }
  }, []);

  /** Saklı jetonla oturumu geri yükler (açılışta ve uygulama öne gelince). */
  const geriYukle = useCallback(async () => {
    const sonuc = await koordinator.yenile();
    if (sonuc.tur === "tamam") await kullaniciYukle();
  }, [kullaniciYukle]);

  useEffect(() => {
    yenileyiciBagla(koordinator.yenile, () => {
      void temizle();
    });
    void (async () => {
      try {
        await ilkKurulumTemizligi();
        await geriYukle();
      } finally {
        setHazir(true);
      }
    })();
  }, [geriYukle, temizle]);

  // Açılışta ağ yoktuysa: uygulama öne gelince oturum yeniden denenir.
  useEffect(() => {
    const abone = AppState.addEventListener("change", (durum) => {
      if (durum === "active" && !girisli.current) void geriYukle();
    });
    return () => abone.remove();
  }, [geriYukle]);

  /** Kod ya da kayıt sonrası: dönüş adresinden kodu al, jetona çevir. */
  async function tamamla(redirectTo: string) {
    const bekleyen = istek.current;
    if (!bekleyen) throw new Error("Giriş isteği bulunamadı. Lütfen yeniden deneyin.");
    const jeton = await kodDegistir(koduAl(redirectTo, bekleyen.durum), bekleyen.dogrulayici);
    istek.current = null;
    await jetonlariYaz(jeton);
    // Misafir sepeti girişte kullanıcınınkiyle birleşti; misafir kimliği artık gereksiz.
    await sepetKimligiSil();
    await kullaniciYukle();
    degisti.current?.();
  }

  async function istekHazirla(): Promise<GirisIstegi> {
    const yeni = await girisBaslat();
    istek.current = yeni;
    return yeni;
  }

  const deger: OturumDegeri = {
    hazir,
    kullanici,

    async parolaGonder(email, parola) {
      const bekleyen = await istekHazirla();
      if (bekleyen.hazirKod) {
        // Sunucuda açık oturum var: kod hazır, parola adımı gereksiz.
        const jeton = await kodDegistir(bekleyen.hazirKod, bekleyen.dogrulayici);
        istek.current = null;
        await jetonlariYaz(jeton);
        await sepetKimligiSil();
        await kullaniciYukle();
        degisti.current?.();
        return null;
      }
      const yanit = await api.post<any>("/auth/sign-in", { email, password: parola, authRequestId: bekleyen.authRequestId });
      if (yanit.verificationRequired) return { challengeId: yanit.challengeId, maskedEmail: yanit.maskedEmail };
      await tamamla(yanit.redirectTo);
      return null;
    },

    async kodGonder(challengeId, kod, kurtarma = false) {
      const dogrula = () =>
        api.post<any>("/auth/sign-in/verify", {
          challengeId,
          ...(kurtarma ? { recoveryCode: kod } : { code: kod }),
          authRequestId: istek.current?.authRequestId
        });
      let yanit;
      try {
        yanit = await dogrula();
      } catch (hata) {
        /*
         * Kod ekranında uzun beklenip (kod yeniden istenince) yetkilendirme
         * isteğinin 15 dakikası dolduysa: sunucu kodu harcamadan reddediyor,
         * yeni istek açıp aynı kodu bir kez daha gönderiyoruz.
         */
        if (!(hata instanceof ApiHatasi) || hata.ayrinti?.reason !== "auth_request_expired") throw hata;
        await istekHazirla();
        yanit = await dogrula();
      }
      await tamamla(yanit.redirectTo);
    },

    async koduYenidenGonder(challengeId) {
      const yanit = await api.post<{ retryAfterSeconds: number }>("/auth/sign-in/resend", { challengeId });
      return yanit.retryAfterSeconds ?? 30;
    },

    async kayitOl(adSoyad, email, parola) {
      const bekleyen = await istekHazirla();
      const yanit = await api.post<any>("/auth/register", {
        fullName: adSoyad,
        email,
        password: parola,
        authRequestId: bekleyen.authRequestId
      });
      await tamamla(yanit.redirectTo);
    },

    async cikis() {
      await koordinator.bekle();
      await api.post("/auth/sign-out", {}).catch(() => {});
      // Çıkış isteği jetonu yenilemiş olabilir: en güncel olanı iptal et.
      const yenileme = await jetonOku(sunucu()).catch(() => null);
      if (yenileme) await iptalEt(yenileme).catch(() => {});
      await temizle();
      veriDosyalariniSil();
      degisti.current?.();
    },

    yenile: () => (girisli.current ? kullaniciYukle() : geriYukle())
  };

  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>;
}

export function useOturum() {
  const d = useContext(Baglam);
  if (!d) throw new Error("useOturum OturumSaglayici içinde kullanılmalı");
  return d;
}

export const useGirisli = () => Boolean(useOturum().kullanici);
