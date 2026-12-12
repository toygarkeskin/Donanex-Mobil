# Kimlik doğrulama akışı

OAuth 2.1 yetkilendirme kodu + PKCE, istemci `donanex-mobil`. Tarayıcı açılmaz; parola ve kod uygulama ekranlarında girilip doğrudan sunucuya gönderilir.

```mermaid
sequenceDiagram
  participant U as Uygulama
  participant S as Sunucu
  U->>S: GET /oauth/authorize (code_challenge, state, prompt=login)
  S-->>U: redirectTo?auth=…
  U->>S: POST /api/auth/sign-in (e-posta, parola)
  S-->>U: challengeId (kod e-postaya gider)
  U->>S: POST /api/auth/sign-in/verify (kod)
  S-->>U: donanexmobil://giris?code&state
  U->>S: POST /oauth/token (code, code_verifier)
  S-->>U: access_token, refresh_token
```

- `code_verifier` 48 rastgele bayt (`expo-crypto`), `state` 16 bayt; `state` tutmazsa yanıt reddedilir.
- Dönüş adresi açılmaz, yalnızca metin olarak okunur.

## Jeton yaşam döngüsü (`src/lib/yenileme.ts`)

| Olay | Davranış |
|---|---|
| Açılış | Saklı jeton yalnızca onu veren sunucuya gönderilir |
| Eşzamanlı 401 | Tek yenileme; diğerleri sonucu bekler |
| 400/401/403 | Jeton silinir, yeniden giriş |
| Ağ hatası, zaman aşımı, 429, 5xx | Jeton kalır; uygulama öne gelince yeniden denenir |
| Çıkış | Süren yenileme beklenir, `sign-out` ve `revoke`, yerel kayıt silinir |

Bilinen sınır: sunucu yenilemeyi işleyip yanıt yolda kaybolursa uygulamadaki jeton harcanmış olur; sonraki denemede sunucu zinciri kapatır ve yeniden giriş gerekir. Bu, sunucunun yeniden kullanım korumasının beklenen sonucudur.

## Yükseltme etkisi

Saklama biçimi değişti (`{ s: sunucu, t: jeton }`). Önceki sürümden güncellenen uygulama **bir kez yeniden giriş ister**.
