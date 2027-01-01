import { act, createElement } from "react";
import Home from "@/app/(sekmeler)/index";
import Products from "@/app/(sekmeler)/urunler";
import Addresses from "@/app/adresler";
import Notifications from "@/app/bildirimler";
import Points from "@/app/puanlar";
import Stores from "@/app/magazalar";
import Security from "@/app/guvenlik";
import Checkout from "@/app/odeme/index";
import Giris from "@/app/giris";
import { ProductReviews } from "@/features/catalog/product-reviews";
import { api } from "@/lib/api";
import { press, render, type, waitFor } from "../support/render";

let mockParams: Record<string, string> = {};
let mockAddressChange = false;
const mockFocus: (() => void)[] = [];
const mockCartLoad = jest.fn(async () => {});

jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual("react");
  const router = { push: jest.fn(), replace: jest.fn(), navigate: jest.fn(), canGoBack: () => false };
  return {
    Redirect: () => null,
    Tabs: { Screen: () => null },
    Stack: { Screen: () => null },
    useRouter: () => router,
    useLocalSearchParams: () => mockParams,
    useFocusEffect: (effect: () => void) =>
      useEffect(() => {
        mockFocus.push(effect);
        effect();
      }, [effect]),
  };
});
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock("@/components/tab-bar", () => ({ useTabBarSpace: () => 80 }));
jest.mock("@/components/toast", () => {
  const toast = jest.fn();
  return { useToast: () => toast };
});
jest.mock("@/features/auth/passkey-manager", () => ({ PasskeyManager: () => null }));
jest.mock("@/features/catalog/product-card", () => ({ ProductCard: () => null }));
jest.mock("@/features/catalog/home-slider", () => ({ HomeSlider: () => null }));
jest.mock("@/features/cart/cart", () => ({
  useCart: () => ({ items: [], yuklendi: true, hata: "ağ yok", subtotal: null, yukle: mockCartLoad }),
}));
jest.mock("@/features/auth/session", () => {
  const session = {
    kullanici: { id: "u1", fullName: "Ada Test", email: "a@test.example" },
    hazir: true,
    parolaGonder: async () => ({ challengeId: "c1", maskedEmail: "a***@test" }),
  };
  return { useSession: () => session };
});
jest.mock("@/lib/server", () => ({ ...jest.requireActual("@/lib/server"), canChangeServer: () => mockAddressChange }));
jest.mock("@/lib/api", () => ({
  ...jest.requireActual("@/lib/api"),
  api: Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn() }),
}));

const get = (api as unknown as { get: jest.Mock }).get;

jest.setTimeout(60_000);
beforeEach(() => {
  get.mockReset();
  mockCartLoad.mockClear();
  mockParams = {};
  mockFocus.length = 0;
});

it("names data export and throttled sign-in in the security history", async () => {
  const event = (id: string, action: string) => ({ id, action, createdAt: "2026-12-01T10:00:00Z", method: null, ip: null });
  get.mockResolvedValue({
    score: 80, level: "iyi", checks: [], sessions: [], passkeyCount: 0, trustedDeviceCount: 0,
    events: [event("1", "user.data_exported"), event("2", "user.signin_throttled")],
  });
  const screen = await render(createElement(Security));
  await waitFor(() => expect(screen.text()).toContain("Kişisel veriler indirildi"));
  expect(screen.text()).toContain("Çok fazla deneme: giriş bekletildi");
});

describe("a failed first load", () => {
  it("offers a retry on the security screen", async () => {
    get.mockRejectedValue(new Error("ağ yok"));
    const screen = await render(createElement(Security));
    const before = get.mock.calls.length;
    await press(screen.button("Tekrar dene"));
    expect(get.mock.calls.length).toBeGreaterThan(before);
  });

  it("does not claim there are no saved addresses", async () => {
    get.mockRejectedValueOnce(new Error("ağ yok"));
    const screen = await render(createElement(Addresses));
    expect(screen.text()).not.toContain("Kayıtlı adresiniz yok");
    get.mockResolvedValue({ items: [] });
    await press(screen.button("Tekrar dene"));
    await waitFor(() => expect(screen.text()).toContain("Kayıtlı adresiniz yok"));
  });

  it.each([
    ["notifications", Notifications, "Bildirim yok"],
    ["points", Points, "Henüz puan hareketi yok"],
    ["stores", Stores, "Henüz mağaza yok"],
  ])("offers a retry instead of an empty list of %s", async (_name, Screen, emptyText) => {
    get.mockRejectedValue(new Error("ağ yok"));
    const screen = await render(createElement(Screen));
    await waitFor(() => expect(screen.button("Tekrar dene")).toBeTruthy());
    expect(screen.text()).not.toContain(emptyText);
    get.mockResolvedValue({ items: [], unread: 0, balance: 0 });
    await press(screen.button("Tekrar dene"));
    await waitFor(() => expect(screen.text()).toContain(emptyText));
  });

  it.each([true, false])("offers the server address on the home screen only when it can be changed (%s)", async (allowed) => {
    mockAddressChange = allowed;
    get.mockRejectedValue(new Error("ağ yok"));
    const screen = await render(createElement(Home));
    await waitFor(() => expect(screen.text()).toContain("Mağazaya ulaşılamadı"));
    expect(Boolean(screen.button("Sunucu adresini değiştir"))).toBe(allowed);
  });

  it("does not claim the cart is empty at checkout", async () => {
    get.mockRejectedValue(new Error("ağ yok"));
    const screen = await render(createElement(Checkout));
    expect(screen.text()).not.toContain("Sepetiniz boş");
    await press(screen.button("Tekrar dene"));
    expect(mockCartLoad).toHaveBeenCalled();
  });
});

describe("coming back to a screen", () => {
  it("applies the same category again when it is chosen on the home screen", async () => {
    const category = (slug: string, name: string) => ({ id: slug, slug, name, productCount: 1 });
    get.mockImplementation(async (path: string) =>
      path === "/categories"
        ? { items: [category("laptop", "Laptop"), category("klavye", "Klavye")] }
        : { items: [], page: 1, pages: 1, total: 0 },
    );
    const lastRequest = () => get.mock.calls.at(-1)?.[0];
    mockParams = { kategori: "laptop", an: "1" };
    const screen = await render(createElement(Products));
    await press(screen.button("Klavye"));
    await waitFor(() => expect(lastRequest()).toContain("category=klavye"));

    mockParams = { kategori: "laptop", an: "2" };
    await type(screen.labelled("Ürün ara"), "x"); // any re-render picks up the new parameters
    await waitFor(() => expect(lastRequest()).toContain("category=laptop"));
  });

  it("keeps the loaded home screen when a refresh fails", async () => {
    get.mockResolvedValue({ items: [] });
    const screen = await render(createElement(Home));
    await waitFor(() => expect(screen.text()).toContain("Son gelenler."));
    get.mockRejectedValue(new Error("ağ yok"));
    await screen.pullToRefresh();
    expect(screen.text()).toContain("Son gelenler.");
    expect(screen.text()).not.toContain("Mağazaya ulaşılamadı");
  });

  it("asks for the unread count again", async () => {
    let unread = 3;
    get.mockImplementation(async (path: string) => (path.includes("unread-count") ? { unread } : { items: [] }));
    const screen = await render(createElement(Home));
    await waitFor(() => expect(screen.labelled("Bildirimler, 3 okunmamış")).toBeTruthy());
    unread = 0;
    await act(async () => mockFocus.at(-1)?.());
    await waitFor(() => expect(screen.labelled("Bildirimler")).toBeTruthy());
  });
});

it("starts a new sign-in with the e-mailed code after a recovery attempt", async () => {
  const screen = await render(createElement(Giris));
  const signIn = async () => {
    await type(screen.labelled("E-posta"), "a@test.example");
    await type(screen.labelled("Parola"), "sifre12345");
    await press(screen.button("Devam et"));
  };
  await signIn();
  await press(screen.button("Kurtarma kodu kullanın"));
  await press(screen.button("Farklı hesap"));
  await signIn();
  expect(screen.text()).toContain("6 haneli bir kod gönderdik");
});

it("says that editing a review replaces the old one", async () => {
  get.mockImplementation(async (path: string) =>
    path.includes("yorum-hakki")
      ? { canReview: true, hasReview: true, message: "" }
      : { items: [], total: 0, page: 1, pages: 1, summary: null },
  );
  const screen = await render(createElement(ProductReviews, { urunId: "u1" }));
  await waitFor(() => expect(screen.button("Yorumumu düzenle")).toBeTruthy());
  await press(screen.button("Yorumumu düzenle"));
  expect(screen.text()).toContain("önceki yorumunuzun yerine geçer");
});

it("fills the form with the user's own review", async () => {
  get.mockImplementation(async (path: string) =>
    path.includes("yorum-hakki")
      ? { canReview: true, hasReview: true, message: "", review: { rating: 4, body: "Eski yorum metnim" } }
      : { items: [], total: 0, page: 1, pages: 1, summary: null },
  );
  const screen = await render(createElement(ProductReviews, { urunId: "u1" }));
  await waitFor(() => expect(screen.button("Yorumumu düzenle")).toBeTruthy());
  await press(screen.button("Yorumumu düzenle"));
  const field = screen.labelled("Yorumunuz");
  expect(field?.props.value ?? field?.props.text).toBe("Eski yorum metnim");
});

it("loads older notifications and keeps the opened one read", async () => {
  const notification = (id: string, title: string) => ({ id, title, createdAt: "2026-12-01T10:00:00Z", readAt: null, url: null });
  get.mockImplementation(async (path: string) =>
    path.includes("page=2")
      ? { items: [notification("2", "Eski bildirim")], unread: 2, page: 2, pages: 2 }
      : { items: [notification("1", "Yeni bildirim")], unread: 2, page: 1, pages: 2 },
  );
  (api as unknown as { post: jest.Mock }).post.mockResolvedValue({});
  const screen = await render(createElement(Notifications));
  await waitFor(() => expect(screen.button("Yeni bildirim")).toBeDefined());
  await press(screen.button("Yeni bildirim"));
  await screen.scrollToEnd();
  await waitFor(() => expect(screen.button("Eski bildirim")).toBeDefined());
  expect(screen.labelled("Yeni bildirim")).toBeDefined();
  expect(screen.labelled("Okunmamış. Eski bildirim")).toBeDefined();
});

it("loads the stores after the first page", async () => {
  const page = (no: number, name: string) => ({ items: [{ id: name, slug: name, name, productCount: 1 }], page: no, pages: 2, total: 2 });
  get.mockImplementation(async (path: string) => (path.includes("page=2") ? page(2, "Zirve Donanım") : page(1, "Ada Bilgisayar")));
  const screen = await render(createElement(Stores));
  await waitFor(() => expect(screen.text()).toContain("Ada Bilgisayar"));
  await screen.scrollToEnd();
  await waitFor(() => expect(screen.text()).toContain("Zirve Donanım"));
  expect(screen.text()).toContain("Ada Bilgisayar");
});

it("ignores a late answer of the previous store search", async () => {
  const store = (name: string) => ({ items: [{ id: name, slug: name, name, productCount: 1 }] });
  let answerFirst: (value: unknown) => void = () => {};
  get.mockImplementation((path: string) =>
    path.includes("q=yeni") ? Promise.resolve(store("Yeni Mağaza")) : new Promise((resolve) => (answerFirst = resolve)),
  );
  const screen = await render(createElement(Stores));
  await waitFor(() => expect(get).toHaveBeenCalledTimes(1));
  await type(screen.labelled("Mağaza ara"), "yeni");
  await waitFor(() => expect(screen.text()).toContain("Yeni Mağaza"));
  await act(async () => answerFirst(store("Eski Mağaza")));
  expect(screen.text()).not.toContain("Eski Mağaza");
});
