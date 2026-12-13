import * as Crypto from "expo-crypto";
import { api } from "@/lib/api";

/*
 * OAuth 2.1 yetkilendirme kodu + PKCE, telefon için.
 *
 * Web sitesiyle aynı sunucu akışı; tek fark tarayıcıya hiç gidilmemesi:
 *   1. /oauth/authorize JSON olarak çağrılır → bekleyen isteğin kimliği
 *   2. /api/auth/sign-in (parola) → e-postaya 6 haneli kod gider
 *   3. /api/auth/sign-in/verify (kod) → dönüş adresi, içinde yetkilendirme kodu
 *   4. /oauth/token (kod + doğrulayıcı) → erişim + yenileme jetonu
 * Dönüş adresi "donanexmobil://giris?code=…" hiç açılmıyor; kod oradan okunuyor.
 */
export const OAUTH_CLIENT_ID = "donanex-mobil";
export const OAUTH_REDIRECT_URI = "donanexmobil://giris";
const KAPSAM = "openid profile email shop";

export interface TokenSet {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
}

export interface SignInRequest {
  authRequestId: string | null;
  dogrulayici: string;
  durum: string;
  /** Tarayıcı oturumu zaten açıksa sunucu kodu doğrudan verir. */
  hazirKod: string | null;
}

const base64url = (b64: string) => b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

function rastgele(bayt: number): string {
  const dizi = Crypto.getRandomBytes(bayt);
  let ikili = "";
  dizi.forEach((b) => (ikili += String.fromCharCode(b)));
  return base64url(btoa(ikili));
}

/** React Native'in URL'si searchParams desteklemiyor; basit ayrıştırıcı. */
export function queryParam(adres: string, ad: string): string | null {
  const eslesme = adres.match(new RegExp(`[?&#]${ad}=([^&#]*)`));
  return eslesme ? decodeURIComponent(eslesme[1].replace(/\+/g, " ")) : null;
}

export async function startSignIn(): Promise<SignInRequest> {
  const dogrulayici = rastgele(48);
  const ozet = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, dogrulayici, {
    encoding: Crypto.CryptoEncoding.BASE64
  });
  const durum = rastgele(16);

  const yol =
    `/oauth/authorize?response_type=code&client_id=${OAUTH_CLIENT_ID}` +
    `&redirect_uri=${encodeURIComponent(OAUTH_REDIRECT_URI)}&scope=${encodeURIComponent(KAPSAM)}` +
    `&state=${durum}&code_challenge=${base64url(ozet)}&code_challenge_method=S256` +
    // Her girişte parola + kod: misafir sepeti ancak bu adımda hesaba taşınıyor.
    `&prompt=login`;

  const { redirectTo } = await api.get<{ redirectTo: string }>(yol);
  if (redirectTo.startsWith(OAUTH_REDIRECT_URI)) {
    return { authRequestId: null, dogrulayici, durum, hazirKod: readAuthorizationCode(redirectTo, durum) };
  }
  return { authRequestId: queryParam(redirectTo, "auth"), dogrulayici, durum, hazirKod: null };
}

/** Dönüş adresinden kodu çıkarır; state tutmazsa reddeder (araya giren yanıt). */
export function readAuthorizationCode(redirectTo: string, durum: string): string {
  if (queryParam(redirectTo, "state") !== durum) throw new Error("Giriş yanıtı doğrulanamadı. Lütfen yeniden deneyin.");
  const kod = queryParam(redirectTo, "code");
  if (!kod) throw new Error("Sunucu yetkilendirme kodu vermedi.");
  return kod;
}

export function exchangeCode(kod: string, dogrulayici: string): Promise<TokenSet> {
  return api<TokenSet>("/oauth/token", {
    method: "POST",
    form: {
      grant_type: "authorization_code",
      code: kod,
      redirect_uri: OAUTH_REDIRECT_URI,
      client_id: OAUTH_CLIENT_ID,
      code_verifier: dogrulayici
    }
  });
}

export function refreshTokens(yenileme: string): Promise<TokenSet> {
  return api<TokenSet>("/oauth/token", {
    method: "POST",
    form: { grant_type: "refresh_token", refresh_token: yenileme, client_id: OAUTH_CLIENT_ID }
  });
}
