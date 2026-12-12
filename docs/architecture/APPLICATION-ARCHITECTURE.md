# Uygulama mimarisi

```
ekranlar (src/app)
   │
bileşenler (src/components)     durum (src/state)
   │                              │
   └──────────── src/lib ─────────┘
                    │
              Donanex API
```

| Modül | Görev |
|---|---|
| `lib/api.ts` | Tek HTTP istemcisi: jeton, zaman aşımı, 401 tekrarı |
| `lib/yenileme.ts` | Jeton yenileme kuralları (saf, testli) |
| `lib/jetonDeposu.ts` | Sunucuya bağlı jeton kaydı |
| `lib/adres.ts` | Sunucu ve ödeme adresi denetimi |
| `lib/sira.ts` | Sepet isteklerini sıraya koyar |
| `components/useSayfaliListe.tsx` | Sayfalı listeler |

Kurallar:

- `src/app/` yalnızca ekran içerir.
- Fiyat, stok ve yetki sunucunundur; istemci hesaplamaz.
- İş kuralı içeren parçalar React'ten bağımsız modüle alınır ki test edilebilsin.

Kuruluş sırası: sunucu adresi ve sepet kimliği okunur → `Mesaj` → `Oturum` → `Sepet` → `Favori` → gezinme.
