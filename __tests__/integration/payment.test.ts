import { createElement } from "react";
import * as WebBrowser from "expo-web-browser";
import Payment from "@/app/odeme/[siparis]";
import { api } from "@/lib/api";
import { press, render, waitFor } from "../support/render";

const mockToast = jest.fn();
const mockReload = jest.fn(async () => {});

jest.mock("expo-router", () => ({
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ siparis: "o1" }),
  useRouter: () => ({ replace: jest.fn() }),
}));
jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn(async () => ({ type: "dismiss" })) }));
jest.mock("@/features/auth/session", () => {
  const session = { kullanici: { id: "u1" } };
  return { useSession: () => session };
});
jest.mock("@/features/cart/cart", () => ({ useCart: () => ({ yukle: mockReload }) }));
jest.mock("@/components/toast", () => ({ useToast: () => mockToast }));
jest.mock("@/features/orders/placed-order", () => ({
  getPlacedOrder: () => ({ orderId: "o1", orderNumber: "PZ-1", trackingCode: "kod" }),
}));
jest.mock("@/lib/server", () => ({ getServerUrl: () => "https://shop.test" }));
jest.mock("@/lib/api", () => ({ api: Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn() }) }));

const get = (api as unknown as { get: jest.Mock }).get;
const post = (api as unknown as { post: jest.Mock }).post;
const browser = WebBrowser.openBrowserAsync as jest.Mock;

/** The provider is iyzico and the server reports `status` for the order afterwards. */
function server(status: string | Error, paymentPageUrl = "https://sandbox-api.iyzipay.com/checkout") {
  get.mockImplementation(async (path: string) => {
    if (path === "/payments/methods") return { mode: "iyzico" };
    if (status instanceof Error) throw status;
    return { status };
  });
  post.mockResolvedValue({ paymentPageUrl });
}

async function payByCard() {
  const screen = await render(createElement(Payment));
  await waitFor(() => expect(screen.button("Kartla öde")).toBeDefined());
  await press(screen.button("Kartla öde"));
  return screen;
}

jest.setTimeout(30_000);
beforeEach(() => jest.clearAllMocks());

describe("return from the payment page", () => {
  it("asks the server and shows the order as received only when it says paid", async () => {
    server("paid");
    const screen = await payByCard();
    await waitFor(() => expect(screen.text()).toContain("Siparişiniz alındı"));
    expect(get).toHaveBeenCalledWith("/me/orders/o1");
    expect(mockReload).toHaveBeenCalled();
  });

  it("does not claim success when the payment is still pending", async () => {
    server("pending_payment");
    const screen = await payByCard();
    await waitFor(() => expect(mockToast).toHaveBeenCalledWith(expect.stringContaining("tamamlanmadı"), "bilgi"));
    expect(screen.text()).not.toContain("Siparişiniz alındı");
    expect(mockReload).not.toHaveBeenCalled();
  });

  it("tells a cancelled order apart from a failed payment", async () => {
    server("cancelled");
    const screen = await payByCard();
    await waitFor(() => expect(screen.text()).toContain("Sipariş iptal edildi"));
    expect(screen.text()).not.toContain("Ödeme başarısız");
  });

  it("does not send the customer to the emptied cart after a failed payment", async () => {
    server("payment_failed");
    const screen = await payByCard();
    await waitFor(() => expect(screen.text()).toContain("Ödeme başarısız"));
    expect(screen.text()).toContain("ürünleri tekrar sepete ekleyin");
    expect(screen.text()).not.toContain("Sepetinize dönüp");
  });

  it("warns instead of guessing when the result cannot be read", async () => {
    server(new Error("kopuk"));
    const screen = await payByCard();
    await waitFor(() => expect(mockToast).toHaveBeenCalledWith(expect.stringContaining("öğrenilemedi"), "hata"));
    expect(screen.text()).not.toContain("Siparişiniz alındı");
  });

  it("does not open an unsafe payment address", async () => {
    server("paid", "http://kotu.example/pay");
    await payByCard();
    await waitFor(() => expect(mockToast).toHaveBeenCalledWith(expect.stringContaining("güvenli değil"), "hata"));
    expect(browser).not.toHaveBeenCalled();
  });

  it("offers no way to pay until the payment method is known", async () => {
    get.mockRejectedValue(new Error("kopuk"));
    const screen = await render(createElement(Payment));
    await waitFor(() => expect(screen.text()).toContain("Ödeme yöntemi yüklenemedi"));
    expect(screen.button("Kartla öde")).toBeUndefined();
    expect(screen.button("benzetim")).toBeUndefined();
  });
});
