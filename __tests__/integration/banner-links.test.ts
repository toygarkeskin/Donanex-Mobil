import { createElement } from "react";
import Products from "@/app/(sekmeler)/urunler";
import InfoPage from "@/app/bilgi/[anahtar]";
import { api, ApiError } from "@/lib/api";
import { webPathToRoute } from "@/lib/page-content";
import { freshProductListRoute } from "@/lib/product-list-route";
import { press, render, type, waitFor } from "../support/render";

let mockParams: Record<string, string | string[]> = {};

jest.mock("expo-router", () => ({
  Tabs: { Screen: () => null },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => mockParams,
}));
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock("@/components/tab-bar", () => ({ useTabBarSpace: () => 80 }));
// The icon font renders a glyph as text, which would end up in the labels.
jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));
jest.mock("@/features/catalog/product-card", () => ({ ProductCard: () => null }));
jest.mock("@/features/catalog/home-slider", () => ({}));
jest.mock("@/lib/api", () => ({
  ...jest.requireActual("@/lib/api"),
  api: Object.assign(jest.fn(), { get: jest.fn() }),
}));

const get = (api as unknown as { get: jest.Mock }).get;

jest.setTimeout(30_000);
beforeEach(() => {
  get.mockReset();
  mockParams = {};
});

describe("product list opened from a banner", () => {
  const product = { id: "p1", slug: "x", name: "X", stock: 1, storeSlug: "tekno", storeName: "Tekno Depo", brandSlug: "asus", brandName: "ASUS" };
  const category = (slug: string, name: string) => ({ id: slug, slug, name, productCount: 1 });

  /** What a tap on the banner leaves in the route, as the router would hand it over. */
  const follow = (webPath: string) => {
    const route = freshProductListRoute(webPathToRoute(webPath)!);
    // Date.now() may repeat within a test.
    mockParams = { ...Object.fromEntries(new URLSearchParams(route.split("?")[1])), an: String(Math.random()) };
  };
  const requests = () =>
    get.mock.calls
      .map(([path]) => String(path))
      .filter((path) => path.startsWith("/products"))
      .map((path) => Object.fromEntries(new URLSearchParams(path.split("?")[1])));
  const settle = () => new Promise((resolve) => setTimeout(resolve, 500)); // longer than the search delay

  beforeEach(() => {
    get.mockImplementation(async (path: string) =>
      path === "/categories"
        ? { items: [category("laptop", "Laptop"), category("klavye", "Klavye")] }
        : { items: [product], page: 1, pages: 1, total: 1 },
    );
  });

  it.each([
    ["ara=oyuncu+mouse", { q: "oyuncu mouse" }],
    ["kategori=laptop,klavye", { category: "laptop,klavye" }],
    ["magaza=tekno", { store: "tekno" }],
    ["marka=asus,msi", { brand: "asus,msi" }],
    ["min=100&max=500", { minPrice: "100", maxPrice: "500" }],
    ["stokta=true", { inStock: "true" }],
    ["sirala=name_asc", { sort: "name_asc" }],
  ])("asks once, with the filter, for /urunler?%s", async (query, expected) => {
    follow(`/urunler?${query}`);
    const screen = await render(createElement(Products));
    await waitFor(() => expect(screen.text()).toContain("1 ürün"));
    await settle();
    expect(requests()).toEqual([{ sort: "newest", page: "1", pageSize: "20", ...expected }]);
  });

  it("replaces the previous search and filters while the tab is open", async () => {
    follow("/urunler?ara=laptop&marka=asus&sirala=price_asc");
    const screen = await render(createElement(Products));
    await waitFor(() => expect(requests()).toHaveLength(1));
    follow("/urunler?magaza=tekno");
    await screen.rerender(createElement(Products));
    await settle();
    expect(requests().slice(1)).toEqual([{ store: "tekno", sort: "newest", page: "1", pageSize: "20" }]);
  });

  it("names each filter and removes only the one that is tapped", async () => {
    follow("/urunler?magaza=tekno&marka=asus,msi&min=100");
    const screen = await render(createElement(Products));
    await waitFor(() => expect(screen.text()).toContain("ASUS"));
    expect(screen.text()).toContain("Tekno Depo");
    expect(screen.text()).toContain("En az 100 ₺");
    await press(screen.labelled("ASUS filtresini kaldır"));
    await waitFor(() => expect(requests().at(-1)).toMatchObject({ store: "tekno", brand: "msi", minPrice: "100" }));
    expect(screen.labelled("ASUS filtresini kaldır")).toBeUndefined();
  });

  it("searches all products from the search button but keeps the typed text", async () => {
    follow("/urunler?marka=asus");
    const screen = await render(createElement(Products));
    await type(screen.labelled("Ürün ara"), "mouse");
    await waitFor(() => expect(requests().at(-1)).toMatchObject({ q: "mouse", brand: "asus" }));
    mockParams = { kategori: "", ara: "1" };
    await screen.rerender(createElement(Products));
    await waitFor(() => expect(requests().at(-1)).toEqual({ q: "mouse", sort: "newest", page: "1", pageSize: "20" }));
  });

  it("leaves the list as it was when opened without parameters", async () => {
    follow("/urunler?marka=asus");
    const screen = await render(createElement(Products));
    await waitFor(() => expect(requests()).toHaveLength(1));
    mockParams = {};
    await screen.rerender(createElement(Products));
    await settle();
    expect(requests()).toHaveLength(1);
    expect(screen.labelled("ASUS filtresini kaldır")).toBeDefined();
  });

  it("accepts a repeated parameter from an outside link", async () => {
    mockParams = { marka: ["asus", "msi"] };
    await render(createElement(Products));
    await waitFor(() => expect(requests().at(-1)).toMatchObject({ brand: "asus,msi" }));
  });
});

describe("page added in the web panel", () => {
  beforeEach(() => {
    mockParams = { anahtar: "kampanya" };
  });

  it("shows a loading state, then the page", async () => {
    let answer: (value: unknown) => void = () => {};
    get.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const screen = await render(createElement(InfoPage));
    expect(screen.text()).not.toContain("Sayfa bulunamadı");
    answer({ title: "Kış kampanyası", description: "", body: "## Koşullar\nİki al bir öde." });
    await waitFor(() => expect(screen.text()).toContain("Kış kampanyası"));
    expect(screen.text()).toContain("İki al bir öde.");
    expect(get).toHaveBeenCalledWith("/pages/kampanya");
  });

  it("says so when the page does not exist", async () => {
    get.mockRejectedValue(new ApiError("yok", 404));
    const screen = await render(createElement(InfoPage));
    await waitFor(() => expect(screen.text()).toContain("Sayfa bulunamadı"));
    expect(screen.button("Tekrar dene")).toBeUndefined();
  });

  it("offers a retry when it cannot be loaded", async () => {
    get.mockRejectedValueOnce(new ApiError("ağ yok", 0)).mockResolvedValue({ title: "Kış kampanyası", body: "Metin" });
    const screen = await render(createElement(InfoPage));
    await waitFor(() => expect(screen.text()).toContain("ağ yok"));
    expect(screen.text()).not.toContain("Sayfa bulunamadı");
    await press(screen.button("Tekrar dene"));
    await waitFor(() => expect(screen.text()).toContain("Kış kampanyası"));
  });

  it("keeps the built-in text of a fixed page when the server is unreachable", async () => {
    mockParams = { anahtar: "iptal-iade" };
    get.mockRejectedValue(new ApiError("ağ yok", 0));
    const screen = await render(createElement(InfoPage));
    expect(screen.text()).toContain("İptal ve İade Koşulları");
  });
});
