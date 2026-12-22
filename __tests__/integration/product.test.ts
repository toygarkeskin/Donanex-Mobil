import { act, createElement } from "react";
import ProductPage from "@/app/urun/[magaza]/[urun]";
import { api } from "@/lib/api";
import { press, render, waitFor } from "../support/render";

let mockSlug = "ram-16-black";
const mockReplace = jest.fn();
const mockAdd = jest.fn(async () => {});

jest.mock("expo-router", () => ({
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ magaza: "shop", urun: mockSlug }),
  useRouter: () => ({ replace: mockReplace, push: jest.fn() }),
}));
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
jest.mock("@/features/cart/cart", () => ({ useCart: () => ({ ekle: mockAdd }) }));
jest.mock("@/features/catalog/favorites", () => ({ useFavorites: () => ({ var: () => false, degistir: jest.fn() }) }));
jest.mock("@/components/toast", () => ({ useToast: () => jest.fn() }));
jest.mock("@/features/catalog/recommendation-strip", () => ({ RecommendationStrip: () => null }));
jest.mock("@/features/catalog/product-reviews", () => ({ ProductReviews: () => null }));
jest.mock("@/features/catalog/product-questions", () => ({ ProductQuestions: () => null }));
jest.mock("@/features/catalog/product-card", () => ({ ProductCard: () => null }));
jest.mock("@/lib/server", () => ({ imageSource: () => null }));
jest.mock("@/lib/api", () => ({ api: Object.assign(jest.fn(), { get: jest.fn() }), isNotFound: () => false }));

const get = (api as unknown as { get: jest.Mock }).get;
const variant = (id: string, size: string, color: string, stock = 3) => ({
  id,
  slug: `ram-${size}-${color}`.toLowerCase(),
  sku: id,
  options: { Kapasite: size, Renk: color },
  stock,
  price: { cents: 100 },
});

const product = (stock: number) => ({
  id: "p16b",
  slug: "ram-16-black",
  storeSlug: "shop",
  storeName: "Mağaza",
  name: "Bellek",
  categorySlug: "ram",
  imageUrl: null,
  stock,
  price: { cents: 100 },
  variantAxes: ["Kapasite", "Renk"],
  variantOptions: { Kapasite: "16", Renk: "Black" },
  variants: [
    variant("p16b", "16", "Black", stock),
    variant("p32b", "32", "Black"),
    variant("p32w", "32", "White"),
    variant("p8w", "8", "White"),
  ],
});

async function open(stock = 3) {
  get.mockImplementation(async (path: string) => (path.startsWith("/products/") ? product(stock) : { items: [] }));
  const screen = await render(createElement(ProductPage));
  await waitFor(() => expect(screen.text()).toContain("Bellek"));
  return screen;
}

jest.setTimeout(30_000);
beforeEach(() => jest.clearAllMocks());

describe("product variants", () => {
  it("goes to the sibling that keeps the other choices", async () => {
    const screen = await open();
    await press(screen.radio("32"));
    expect(mockReplace).toHaveBeenCalledWith("/urun/shop/ram-32-black");
  });

  it("ignores the late answer of the variant shown before", async () => {
    const answers: Record<string, (value: unknown) => void> = {};
    get.mockImplementation((path: string) =>
      path.startsWith("/products/") ? new Promise((resolve) => (answers[path] = resolve)) : Promise.resolve({ items: [] }),
    );
    mockSlug = "ram-16-black";
    const screen = await render(createElement(ProductPage));
    mockSlug = "ram-32-black";
    await screen.rerender(createElement(ProductPage));
    await act(async () => answers["/products/shop/ram-32-black"]({ ...product(3), name: "Yeni seçenek" }));
    await act(async () => answers["/products/shop/ram-16-black"]({ ...product(3), name: "Eski seçenek" }));
    mockSlug = "ram-16-black";
    expect(screen.text()).toContain("Yeni seçenek");
    expect(screen.text()).not.toContain("Eski seçenek");
  });

  it("falls back to a sibling with the chosen value when the exact combination is missing", async () => {
    const screen = await open();
    await press(screen.radio("8"));
    expect(mockReplace).toHaveBeenCalledWith("/urun/shop/ram-8-white");
  });

  it("adds the shown variant with the chosen quantity, up to its stock", async () => {
    const screen = await open(2);
    await press(screen.labelled("Adedi artır"));
    await press(screen.labelled("Adedi artır"));
    await press(screen.button("Sepete ekle"));
    expect(mockAdd).toHaveBeenCalledWith("p16b", 2);
  });

  it("offers the purchase bar only after the product has been looked at", async () => {
    const screen = await open();
    const bar = () => screen.byTestId("floating-bar")?.props;
    expect(bar()).toMatchObject({ pointerEvents: "none", accessibilityElementsHidden: true });
    await screen.scrollTo(300);
    expect(bar()).toMatchObject({ pointerEvents: "auto", accessibilityElementsHidden: false });
    await screen.scrollTo(0);
    expect(bar()).toMatchObject({ pointerEvents: "none" });
  });

  it("cannot add a sold out variant", async () => {
    const screen = await open(0);
    await press(screen.button("Stokta yok"));
    expect(mockAdd).not.toHaveBeenCalled();
  });
});
