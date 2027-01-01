import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { api, ApiError, setAccessToken, clearGuestCartId, bindRefresher } from "@/lib/api";
import { startSignIn, refreshTokens, exchangeCode, readAuthorizationCode, type SignInRequest, type TokenSet } from "@/features/auth/oauth";
import { cleanUpAfterReinstall, readRefreshToken, deleteRefreshToken, writeRefreshToken } from "@/features/auth/token-store";
import { getServerUrl } from "@/lib/server";
import { deleteDataExports } from "@/features/account/data-export";
import { createRefreshCoordinator } from "@/features/auth/token-refresh";

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  emailVerified?: boolean;
  /** Yetkili olduğu mağazalar (mağaza paneli web'de). */
  stores?: { id: string; slug: string; name: string }[];
}

/** Parola adımından sonra kod bekleniyor. */
export interface CodeRequired {
  challengeId: string;
  maskedEmail: string;
  /** "totp": kod doğrulama uygulamasından okunur; e-postayla yalnızca istenirse gider. */
  method?: "email" | "totp";
}

interface OturumDegeri {
  hazir: boolean;
  kullanici: User | null;
  /** Parola adımı. Kod gerekiyorsa onu döndürür; gerekmiyorsa (güvenilen cihaz) oturum açılır ve null döner. */
  parolaGonder(email: string, parola: string): Promise<CodeRequired | null>;
  /** `kurtarma`: doğrulama kodu yerine tek kullanımlık kurtarma kodu. */
  kodGonder(challengeId: string, kod: string, kurtarma?: boolean): Promise<void>;
  koduYenidenGonder(challengeId: string): Promise<number>;
  kayitOl(adSoyad: string, email: string, parola: string): Promise<void>;
  /** Parolasız, salt okunur örnek müşteri (yalnızca tarayıcı demosu). */
  demoGiris(): Promise<void>;
  cikis(): Promise<void>;
  yenile(): Promise<void>;
}

const Baglam = createContext<OturumDegeri | null>(null);

const iptalEt = (jeton: string) => api("/oauth/revoke", { method: "POST", form: { token: jeton } });

/*
 * Jetonun okunduğu sunucu. Yenileme sürerken adres değişirse jeton yeni adrese
 * ne gönderilir ne de onun adına saklanır.
 */
let jetonSunucusu = "";
const ayniSunucuda = () => {
  // durum 0: geçici sayılır, saklı jeton silinmez.
  if (getServerUrl() !== jetonSunucusu) throw new ApiError("Sunucu adresi değişti.", 0);
};

/* Modül düzeyinde: "aynı anda tek yenileme" kuralı sağlayıcı yeniden kurulsa da geçerli. */
const koordinator = createRefreshCoordinator({
  oku: () => {
    jetonSunucusu = getServerUrl();
    return readRefreshToken(jetonSunucusu);
  },
  yaz: (jeton) => writeRefreshToken(jetonSunucusu, jeton),
  sil: deleteRefreshToken,
  yenile: async (jeton) => {
    ayniSunucuda();
    return refreshTokens(jeton);
  },
  iptalEt: async (jeton) => {
    ayniSunucuda();
    return iptalEt(jeton);
  },
  erisimAyarla: setAccessToken
});

export function SessionProvider({ children, onDegisti }: { children: ReactNode; onDegisti?: () => void }) {
  const [hazir, setHazir] = useState(false);
  const [kullanici, setKullanici] = useState<User | null>(null);
  const istek = useRef<SignInRequest | null>(null);
  const degisti = useRef(onDegisti);
  const girisli = useRef(false);
  useEffect(() => {
    degisti.current = onDegisti;
    girisli.current = Boolean(kullanici);
  }, [onDegisti, kullanici]);

  const temizle = useCallback(async () => {
    koordinator.gecersizKil();
    setAccessToken(null);
    setKullanici(null);
    // Sunucu oturumu düşürdüğünde de indirilen kişisel veri dosyası kalmasın.
    deleteDataExports();
    await deleteRefreshToken();
  }, []);

  async function jetonlariYaz(jeton: TokenSet) {
    // Yeni giriş: yolda kalmış eski bir yenileme bunun üstüne yazamaz.
    koordinator.gecersizKil();
    setAccessToken(jeton.access_token);
    if (jeton.refresh_token) await writeRefreshToken(getServerUrl(), jeton.refresh_token);
  }

  const kullaniciYukle = useCallback(async () => {
    try {
      setKullanici(await api.get<User>("/me"));
    } catch (e) {
      // Ağ hatası oturumu kapatmaz; yalnızca sunucu reddederse kullanıcı düşer.
      if (e instanceof ApiError && (e.durum === 401 || e.durum === 403)) setKullanici(null);
    }
  }, []);

  /** Saklı jetonla oturumu geri yükler (açılışta ve uygulama öne gelince). */
  const geriYukle = useCallback(async () => {
    const sonuc = await koordinator.yenile();
    if (sonuc.tur === "tamam") await kullaniciYukle();
  }, [kullaniciYukle]);

  useEffect(() => {
    bindRefresher(koordinator.yenile, () => {
      void temizle();
    });
    void (async () => {
      try {
        await cleanUpAfterReinstall();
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
    const jeton = await exchangeCode(readAuthorizationCode(redirectTo, bekleyen.durum), bekleyen.dogrulayici);
    istek.current = null;
    await jetonlariYaz(jeton);
    // Misafir sepeti girişte kullanıcınınkiyle birleşti; misafir kimliği artık gereksiz.
    await clearGuestCartId();
    await kullaniciYukle();
    degisti.current?.();
  }

  async function istekHazirla(): Promise<SignInRequest> {
    const yeni = await startSignIn();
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
        const jeton = await exchangeCode(bekleyen.hazirKod, bekleyen.dogrulayici);
        istek.current = null;
        await jetonlariYaz(jeton);
        await clearGuestCartId();
        await kullaniciYukle();
        degisti.current?.();
        return null;
      }
      const yanit = await api.post<any>("/auth/sign-in", { email, password: parola, authRequestId: bekleyen.authRequestId });
      if (yanit.verificationRequired) return { challengeId: yanit.challengeId, maskedEmail: yanit.maskedEmail, method: yanit.method };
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
        if (!(hata instanceof ApiError) || hata.ayrinti?.reason !== "auth_request_expired") throw hata;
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

    async demoGiris() {
      const bekleyen = await istekHazirla();
      const yanit = await api.post<{ redirectTo: string }>("/auth/demo", { account: "customer", authRequestId: bekleyen.authRequestId });
      await tamamla(yanit.redirectTo);
    },

    async cikis() {
      await koordinator.bekle();
      await api.post("/auth/sign-out", {}).catch(() => {});
      // Çıkış isteği jetonu yenilemiş olabilir: en güncel olanı iptal et.
      const yenileme = await readRefreshToken(getServerUrl()).catch(() => null);
      if (yenileme) await iptalEt(yenileme).catch(() => {});
      await temizle();
      degisti.current?.();
    },

    yenile: () => (girisli.current ? kullaniciYukle() : geriYukle())
  };

  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>;
}

export function useSession() {
  const d = useContext(Baglam);
  if (!d) throw new Error("useSession SessionProvider içinde kullanılmalı");
  return d;
}

export const useSignedIn = () => Boolean(useSession().kullanici);
