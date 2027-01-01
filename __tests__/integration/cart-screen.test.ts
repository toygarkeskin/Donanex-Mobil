import { createElement } from "react";
import Cart from "@/app/(sekmeler)/sepet";
import { press, render } from "../support/render";

let mockLine: Record<string, unknown>;
const mockChange = jest.fn(async () => {});

jest.mock("expo-router", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("@/components/tab-bar", () => ({ useTabBarSpace: () => 80 }));
jest.mock("@/components/toast", () => ({ useToast: () => jest.fn() }));
jest.mock("@/features/catalog/recommendation-strip", () => ({ RecommendationStrip: () => null }));
jest.mock("@/features/cart/cart", () => ({
  useCart: () => ({
    items: [mockLine],
    itemCount: mockLine.quantity,
    subtotal: { cents: 100 },
    hasIssues: !mockLine.available,
    canCheckout: mockLine.available,
    yuklendi: true,
    hata: null,
    yukle: jest.fn(),
    adetDegistir: mockChange,
  }),
}));

const line = (quantity: number, stock: number) => ({
  productId: "p1",
  name: "Fare",
  quantity,
  stock,
  available: quantity <= stock,
  issue: quantity <= stock ? null : "insufficient_stock",
  lineTotal: { cents: 100 },
});

jest.setTimeout(30_000);
beforeEach(() => mockChange.mockClear());

describe("lowering the quantity in the cart", () => {
  it.each([
    ["one at a time while there is stock", 5, 9, 4],
    ["straight to the stock when it fell below the quantity", 5, 2, 2],
  ])("goes %s", async (_name, quantity, stock, expected) => {
    mockLine = line(quantity, stock);
    const screen = await render(createElement(Cart));
    await press(screen.labelled("Fare adedini azalt"));
    expect(mockChange).toHaveBeenCalledWith("p1", expected);
  });

  it("is not offered when nothing is left", async () => {
    mockLine = line(5, 0);
    const screen = await render(createElement(Cart));
    await press(screen.labelled("Fare adedini azalt"));
    expect(mockChange).not.toHaveBeenCalled();
  });
});
