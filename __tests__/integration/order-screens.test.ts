import { act, createElement } from "react";
import { Alert } from "react-native";
import Orders from "@/app/siparisler/index";
import OrderPage from "@/app/siparisler/[no]";
import ReturnRequest from "@/app/iade-talebi";
import WarrantyClaim from "@/app/garanti-talebi";
import { api } from "@/lib/api";
import { press, render, type, waitFor } from "../support/render";

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockToast = jest.fn();
let mockParams: Record<string, string> = {};
const mockFocus: (() => void)[] = [];

jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual("react");
  const router = { push: (to: unknown) => mockPush(to), back: () => mockBack(), replace: jest.fn() };
  return {
    Redirect: () => null,
    Stack: { Screen: () => null },
    useRouter: () => router,
    useLocalSearchParams: () => mockParams,
    useFocusEffect: (effect: () => void) =>
      useEffect(() => {
        mockFocus.push(effect);
        return effect();
      }, [effect]),
  };
});
jest.mock("@/features/auth/session", () => {
  const session = { hazir: true, kullanici: { id: "u1" } };
  return { useSession: () => session };
});
jest.mock("@/components/toast", () => {
  const toast = (...args: unknown[]) => mockToast(...args);
  return { useToast: () => toast };
});
// The icon font renders a glyph as text, which would end up in the radio labels.
jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));
jest.mock("@/features/orders/order-detail", () => ({ OrderDetail: () => null }));
jest.mock("@/lib/api", () => ({
  api: Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn() }),
  isNotFound: (e: { durum?: number }) => e?.durum === 404,
}));

const { get, post } = api as unknown as Record<"get" | "post", jest.Mock>;

const order = (changes: object = {}) => ({
  id: "o1",
  orderNumber: "PZ-2026-000001",
  status: "delivered",
  placedAt: "2026-12-01T10:00:00Z",
  total: { cents: 2000 },
  packages: [
    {
      id: "pk1",
      storeName: "Shop",
      status: "delivered",
      returnableUntil: "2030-01-01T00:00:00Z",
      warrantyUntil: "2030-01-01T00:00:00Z",
      items: [{ productId: "p1", name: "Mouse", quantity: 2, unitPrice: { cents: 1000 } }],
      returns: [],
    },
  ],
  ...changes,
});

jest.setTimeout(30_000);
beforeEach(() => {
  jest.clearAllMocks();
  mockFocus.length = 0;
  mockParams = { no: "PZ-2026-000001", paket: "pk1" };
});

describe("order list", () => {
  it("shows the orders and opens one", async () => {
    get.mockResolvedValue({ items: [order()], page: 1, pages: 1 });
    const screen = await render(createElement(Orders));
    await waitFor(() => expect(screen.text()).toContain("PZ-2026-000001"));
    expect(get).toHaveBeenCalledWith("/me/orders?page=1&pageSize=10");
  });

  it("offers a retry when the list cannot be loaded", async () => {
    get.mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ items: [], page: 1, pages: 1 });
    const screen = await render(createElement(Orders));
    await waitFor(() => expect(screen.text()).toContain("offline"));
    await press(screen.button("Tekrar dene"));
    await waitFor(() => expect(screen.text()).toContain("Henüz siparişiniz yok"));
  });
});

describe("coming back to the order list", () => {
  const openAndReturn = async (statusNow: string) => {
    const list = (status: string) => ({ items: [order({ status })], page: 1, pages: 1 });
    get.mockResolvedValue(list("paid"));
    const screen = await render(createElement(Orders));
    await waitFor(() => expect(screen.text()).toContain("PZ-2026-000001"));
    await press(screen.link("PZ-2026-000001"));
    get.mockReset();
    get.mockImplementation(async (path: string) => (path.includes("?page=") ? list(statusNow) : order({ status: statusNow })));
    await act(async () => mockFocus.at(-1)?.());
    return screen;
  };
  const listRequests = () => get.mock.calls.filter(([path]) => String(path).includes("?page="));

  it("shows the new status of an order that changed meanwhile", async () => {
    const screen = await openAndReturn("cancelled");
    await waitFor(() => expect(screen.text()).toContain("İptal edildi"));
  });

  it("keeps the list, and so the place in it, when nothing changed", async () => {
    await openAndReturn("paid");
    expect(get).toHaveBeenCalledTimes(1);
    expect(listRequests()).toHaveLength(0);
  });
});

describe("order page", () => {
  it("offers payment only while the order awaits it", async () => {
    get.mockResolvedValue(order({ status: "pending_payment" }));
    const screen = await render(createElement(OrderPage));
    await press(screen.button("Ödemeye devam et"));
    expect(mockPush).toHaveBeenCalledWith("/odeme/o1");
  });

  const pack = (status: string) => ({ ...order().packages[0], id: status, status });

  it.each([
    ["pending_payment", ["pending"], true],
    ["paid", ["pending"], true],
    ["paid", ["shipped", "preparing"], true],
    ["paid", ["shipped"], false],
    ["completed", ["delivered", "cancelled"], false],
    ["cancelled", ["cancelled"], false],
  ])("%s order with %j packages can be cancelled: %s", async (status, packages, cancellable) => {
    get.mockResolvedValue(order({ status, packages: packages.map(pack) }));
    const screen = await render(createElement(OrderPage));
    expect(!!screen.button("Siparişi iptal et")).toBe(cancellable);
    expect(!!screen.button("Ödemeye devam et")).toBe(status === "pending_payment");
  });

  it("cancels after a confirmation that names what stays", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    get.mockResolvedValueOnce(order({ status: "paid", packages: [pack("shipped"), pack("preparing")] }));
    get.mockResolvedValue(order({ status: "paid", packages: [pack("shipped"), pack("cancelled")] }));
    post.mockResolvedValue({});
    const screen = await render(createElement(OrderPage));
    await press(screen.button("Siparişi iptal et"));
    expect(post).not.toHaveBeenCalled();
    expect(alert.mock.calls[0][1]).toContain("yalnızca kargoya verilmemiş paketleri");

    alert.mock.calls[0][2]?.find((b) => b.text === "İptal et")?.onPress?.();
    await waitFor(() => expect(screen.button("Siparişi iptal et")).toBeUndefined());
    expect(post).toHaveBeenCalledWith("/me/orders/o1/cancel");
    alert.mockRestore();
  });

  it("does not report a finished cancellation as failed when the order cannot be read again", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    get.mockResolvedValueOnce(order({ status: "paid", packages: [pack("preparing")] })).mockRejectedValueOnce(new Error("ağ yok"));
    get.mockResolvedValue(order({ status: "cancelled", packages: [pack("cancelled")] }));
    post.mockResolvedValue({});
    const screen = await render(createElement(OrderPage));
    await press(screen.button("Siparişi iptal et"));
    await act(async () => alert.mock.calls[0][2]?.find((b) => b.text === "İptal et")?.onPress?.());
    alert.mockRestore();

    expect(mockToast).toHaveBeenCalledWith(expect.stringContaining("iptal edildi"), "basari");
    expect(mockToast).not.toHaveBeenCalledWith(expect.anything(), "hata");
    expect(screen.button("Siparişi iptal et")).toBeUndefined();
    await press(screen.button("Tekrar dene"));
    await waitFor(() => expect(screen.button("Tekrar dene")).toBeUndefined());
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("says an unknown order does not exist", async () => {
    get.mockRejectedValue(Object.assign(new Error("yok"), { durum: 404 }));
    const screen = await render(createElement(OrderPage));
    await waitFor(() => expect(screen.text()).toContain("Sipariş bulunamadı"));
    expect(screen.button("Ödemeye devam et")).toBeUndefined();
  });
});

describe("return request", () => {
  it("sends the package, the reason and the chosen quantity", async () => {
    get.mockResolvedValue(order());
    post.mockResolvedValue({ message: "ok" });
    const screen = await render(createElement(ReturnRequest));
    await press(screen.button("Talebi gönder"));
    expect(post).not.toHaveBeenCalled();
    expect(screen.text()).toContain("İade sebebini seçin");

    await press(screen.radio("Kargoda hasar görmüş"));
    await press(screen.labelled("Mouse bir artır"));
    await press(screen.button("Talebi gönder"));
    expect(post).toHaveBeenCalledWith("/me/returns", {
      packageId: "pk1",
      reason: "damaged_in_shipping",
      note: null,
      items: [{ productId: "p1", quantity: 2 }],
    });
    expect(mockBack).toHaveBeenCalled();
  });

  it("estimates the refund after the coupon, rounded per unit like the server", async () => {
    const base = order();
    const items = [{ ...base.packages[0].items[0], discount: { cents: 301 } }];
    get.mockResolvedValue({ ...base, packages: [{ ...base.packages[0], items }] });
    const screen = await render(createElement(ReturnRequest));
    await press(screen.labelled("Mouse bir artır"));
    // 2 × (1000 − ⌈301 / 2⌉)
    expect(screen.text()).toContain("Tahmini iade tutarı: ₺16,98");
    expect(screen.text()).not.toContain("puan kullandınız");
  });

  it("says that the points part comes back as points", async () => {
    get.mockResolvedValue(order({ loyaltyDiscount: { cents: 500 } }));
    const screen = await render(createElement(ReturnRequest));
    expect(screen.text()).toContain("Tahmini iade tutarı: ₺10,00");
    expect(screen.text()).toContain("puan kullandınız");
  });

  it("asks for an explanation when the reason is 'other'", async () => {
    get.mockResolvedValue(order());
    const screen = await render(createElement(ReturnRequest));
    await press(screen.radio("Diğer"));
    await press(screen.button("Talebi gönder"));
    expect(post).not.toHaveBeenCalled();
    expect(screen.text()).toContain("kısa bir açıklama");
  });
});

describe("warranty claim", () => {
  it("needs at least ten characters, then sends one product", async () => {
    get.mockResolvedValue(order());
    post.mockResolvedValue({ message: "ok" });
    const screen = await render(createElement(WarrantyClaim));
    await type(screen.labelled("Arıza"), "kısa");
    await press(screen.button("Talebi gönder"));
    expect(post).not.toHaveBeenCalled();

    await type(screen.labelled("Arıza"), "Tekerlek hiç dönmüyor");
    await press(screen.button("Talebi gönder"));
    expect(post).toHaveBeenCalledWith("/me/warranty-claims", {
      packageId: "pk1",
      productId: "p1",
      quantity: 1,
      description: "Tekerlek hiç dönmüyor",
    });
  });
});
