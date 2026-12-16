import { errorMessage } from "@/lib/errors";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "expo-router";
import { api } from "@/lib/api";
import { useToast } from "@/components/toast";
import { useSession } from "@/features/auth/session";

interface FavoriDegeri {
  /** Favorideki ürün kimlikleri. */
  ids: string[];
  var(id: string): boolean;
  /** Ekler ya da çıkarır; oturum yoksa giriş ekranına yollar. */
  degistir(id: string): Promise<void>;
  /** Sunucudan yeni okunan listeyi yansıtır (web'de ya da başka cihazda değişmiş olabilir). */
  esitle(ids: string[]): void;
}

const Baglam = createContext<FavoriDegeri | null>(null);

/*
 * Favoriler sunucuda (`/me/favorites`); burada yalnızca kimlik listesi.
 * Web'deki stores/favori.js ile aynı davranış: oturum yoksa giriş istenir,
 * aynı ürüne art arda basış tek isteğe indirilir, hata olursa liste
 * değişmez ve kullanıcıya mesaj gösterilir.
 */
export function FavoritesProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const mesaj = useToast();
  const { kullanici } = useSession();
  const kimin = kullanici?.id ?? null;
  const [ids, setIds] = useState<string[]>([]);
  const [mesgul, setMesgul] = useState<string[]>([]);

  useEffect(() => {
    if (!kimin) {
      setIds([]);
      return;
    }
    let iptal = false;
    api
      .get<{ items: { id: string }[] }>("/me/favorites")
      .then((r) => !iptal && setIds((r.items ?? []).map((u) => u.id)))
      .catch(() => {});
    return () => {
      iptal = true;
    };
  }, [kimin]);

  const degistir = useCallback(
    async (id: string) => {
      if (!kimin) {
        router.push("/giris");
        return;
      }
      if (mesgul.includes(id)) return;
      setMesgul((m) => [...m, id]);
      const vardi = ids.includes(id);
      try {
        if (vardi) {
          await api.delete(`/me/favorites/${id}`);
          setIds((x) => x.filter((y) => y !== id));
        } else {
          await api.put(`/me/favorites/${id}`, {});
          setIds((x) => [...x, id]);
          mesaj("Favorilere eklendi.", "basari");
        }
      } catch (e) {
        mesaj(errorMessage(e), "hata");
      } finally {
        setMesgul((m) => m.filter((y) => y !== id));
      }
    },
    [kimin, ids, mesgul, mesaj, router]
  );

  const deger = useMemo<FavoriDegeri>(() => ({ ids, var: (id) => ids.includes(id), degistir, esitle: setIds }), [ids, degistir]);
  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>;
}

export function useFavorites() {
  const b = useContext(Baglam);
  if (!b) throw new Error("useFavorites, FavoritesProvider dışında kullanılamaz");
  return b;
}
