import { errorMessage } from "@/lib/errors";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { api } from "@/lib/api";
import type { Money } from "@/lib/format";
import { createSerialQueue } from "@/lib/serial-queue";
import { useSession } from "@/features/auth/session";

export interface CartLine {
  productId: string;
  name: string;
  slug?: string;
  storeSlug?: string;
  storeName?: string;
  /** Varyant açıklaması ("Kapasite: 32 GB"); varyantsız üründe yok. */
  variantLabel?: string | null;
  imageUrl?: string;
  quantity: number;
  stock: number;
  unitPrice?: Money;
  lineTotal?: Money;
  available: boolean;
  issue?: string;
}

interface SepetVerisi {
  items: CartLine[];
  itemCount: number;
  subtotal: Money;
  hasIssues: boolean;
  canCheckout: boolean;
}

interface SepetDegeri extends SepetVerisi {
  yuklendi: boolean;
  /** Son yükleme başarısızsa mesajı; "sepet boş" ile karışmasın. */
  hata: string;
  yukle(): Promise<void>;
  ekle(urunId: string, adet?: number): Promise<void>;
  adetDegistir(urunId: string, adet: number): Promise<void>;
  cikar(urunId: string): Promise<void>;
  sifirla(): void;
}

const BOS: SepetVerisi = {
  items: [],
  itemCount: 0,
  subtotal: null,
  hasIssues: false,
  canCheckout: false,
};
const Baglam = createContext<SepetDegeri | null>(null);

/*
 * Sepet sunucuda; burada yalnızca son görülen hali. Her değişiklik sunucunun
 * döndürdüğü güncel sepeti yazıyor — fiyat ve stok istemcide hesaplanmıyor.
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const { hazir, kullanici } = useSession();
  const kimin = kullanici?.id ?? "misafir";
  const [veri, setVeri] = useState<SepetVerisi>(BOS);
  const [yuklendi, setYuklendi] = useState(false);

  const [hata, setHata] = useState("");
  /*
   * Sepet istekleri sırayla gider: art arda basılan "+" düğmelerinde ya da geç
   * gelen bir okumada eski yanıt yeni halin üstüne yazamaz.
   */
  const sira = useRef(createSerialQueue());

  const istek = useCallback(
    (cagri: () => Promise<SepetVerisi>) =>
      sira.current(async () => {
        const s = await cagri();
        setVeri({ ...BOS, ...s });
        setYuklendi(true);
        setHata("");
      }),
    [],
  );

  const yukle = useCallback(async () => {
    try {
      await istek(() => api.get<SepetVerisi>("/cart"));
    } catch (e) {
      setHata(errorMessage(e));
      setYuklendi(true);
    }
  }, [istek]);

  // Giriş ya da çıkışta sepet değişiyor (misafir sepeti kullanıcınınkiyle birleşiyor).
  const sahibi = useRef(kimin);
  useEffect(() => {
    if (sahibi.current !== kimin) {
      sahibi.current = kimin;
      // Önceki hesabın sepeti, yeni yükleme başarısız olsa da ekranda kalmasın.
      // Sıraya konuyor: yoldaki eski yanıt bu temizliğin üstüne yazamaz.
      void sira.current(async () => {
        setVeri(BOS);
        setYuklendi(false);
      });
    }
    if (hazir) void yukle();
  }, [hazir, kimin, yukle]);

  const deger: SepetDegeri = {
    ...veri,
    yuklendi,
    hata,
    yukle,
    ekle: (urunId, adet = 1) =>
      istek(() =>
        api.post<SepetVerisi>("/cart/items", {
          productId: urunId,
          quantity: adet,
        }),
      ),
    adetDegistir: (urunId, adet) =>
      istek(() =>
        api.put<SepetVerisi>(`/cart/items/${urunId}`, { quantity: adet }),
      ),
    cikar: (urunId) =>
      istek(() => api.delete<SepetVerisi>(`/cart/items/${urunId}`)),
    // Sipariş sonrası: hemen boşalt, ardından sunucudaki hali oku.
    sifirla() {
      setVeri(BOS);
      setYuklendi(false);
      void yukle();
    },
  };

  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>;
}

export function useCart() {
  const d = useContext(Baglam);
  if (!d) throw new Error("useCart CartProvider içinde kullanılmalı");
  return d;
}
