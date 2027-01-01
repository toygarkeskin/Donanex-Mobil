import { createElement } from "react";
import { press, render, type, waitFor } from "../support/render";
import Checkout from "@/app/odeme/index";
import { api, ApiError } from "@/lib/api";

const mockReplace = jest.fn();
const mockToast = jest.fn();
let mockUser: object | null = null;
const mockCart = {
  yuklendi: true,
  items: [{ productId: "p1" }],
  itemCount: 1,
  subtotal: { cents: 10000 },
  canCheckout: true,
  yukle: jest.fn(async () => {}),
  sifirla: jest.fn(),
};

jest.mock("expo-router", () => ({ useRouter: () => ({ replace: mockReplace }) }));
jest.mock("expo-crypto", () => ({ randomUUID: () => "key-0123456789abcdef" }));
jest.mock("@/features/auth/session", () => ({ useSession: () => ({ kullanici: mockUser }) }));
jest.mock("@/features/cart/cart", () => ({ useCart: () => mockCart }));
jest.mock("@/components/toast", () => ({ useToast: () => mockToast }));
jest.mock("@/lib/api", () => ({
  ...jest.requireActual("@/lib/api"),
  api: Object.assign(jest.fn(), { get: jest.fn() }),
}));

const send = api as unknown as jest.Mock;
const open = () => render(createElement(Checkout));
const confirm = (screen: Awaited<ReturnType<typeof open>>) => press(screen.button("Siparişi onayla"));

// The first render loads the whole UI tree; a cold run needs more than the default.
jest.setTimeout(30_000);
beforeEach(() => {
  jest.clearAllMocks();
  mockUser = null;
});

describe("checkout", () => {
  it("sends the shown total with an idempotency key and opens payment", async () => {
    send.mockResolvedValue({ orderId: "o1", orderNumber: "PZ-1", trackingCode: "kod" });
    const screen = await open();
    await confirm(screen);
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/odeme/o1"));
    const [path, options] = send.mock.calls[0];
    expect(path).toBe("/orders");
    expect(options.basliklar["Idempotency-Key"]).toBe("key-0123456789abcdef");
    expect(options.body.expectedTotalCents).toBe(10000);
    expect(mockCart.sifirla).toHaveBeenCalled();
  });

  it("asks to confirm again after a price change, with the same key", async () => {
    send.mockRejectedValueOnce(new ApiError("Fiyat değişti", 409, "conflict", { reason: "price_changed" }));
    send.mockResolvedValueOnce({ orderId: "o2", orderNumber: "PZ-2" });
    const screen = await open();
    await confirm(screen);
    await waitFor(() => expect(mockCart.yukle).toHaveBeenCalled());
    await waitFor(() => expect(screen.text()).toMatch(/fiyatı değişti/));
    expect(mockReplace).not.toHaveBeenCalled();

    await confirm(screen);
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/odeme/o2"));
    expect(send.mock.calls[1][1].basliklar).toEqual(send.mock.calls[0][1].basliklar);
  });

  it("does not send a second order while one is in flight", async () => {
    send.mockReturnValue(new Promise(() => {}));
    const screen = await open();
    await confirm(screen);
    await press(screen.busyButton());
    expect(send).toHaveBeenCalledTimes(1);
  });
});

describe("paying with points", () => {
  const get = (api as unknown as { get: jest.Mock }).get;
  let balance = 0;
  let mode = "simulated";
  beforeEach(() => {
    balance = 150;
    mode = "simulated";
    mockUser = { id: "u1", email: "a@example.com", fullName: "Ada Yılmaz" };
    get.mockImplementation(async (path: string) => {
      if (path === "/payments/methods") return { mode };
      if (path === "/me/loyalty") return { balance, pointValueCents: 50, maxRedeemPercent: 50, items: [] };
      return { items: [] };
    });
  });

  it("sends the points and the reduced total, never more than half of the order", async () => {
    send.mockResolvedValue({ orderId: "o1", orderNumber: "PZ-1" });
    const screen = await open();
    // Half of ₺100 is 100 points of ₺0.50, although the balance is 150.
    await type(screen.labelled("Kullanılacak puan"), "999");
    expect(screen.text()).toContain("Puan indirimi (100 puan)");
    expect(screen.text()).toContain("−₺50,00");
    await confirm(screen);
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/odeme/o1"));
    expect(send.mock.calls[0][1].body).toMatchObject({ loyaltyPoints: 100, expectedTotalCents: 5000 });
  });

  it("does not offer points while card payment is on", async () => {
    mode = "iyzico";
    const screen = await open();
    await waitFor(() => expect(get).toHaveBeenCalledWith("/me/loyalty"));
    expect(screen.labelled("Kullanılacak puan")).toBeUndefined();
  });

  it("reads the balance again when the server refuses the points", async () => {
    send.mockRejectedValueOnce(new ApiError("Yeterli puanınız yok. Bakiyeniz: 10.", 422, "validation"));
    const screen = await open();
    await press(screen.button("En çok"));
    balance = 10;
    await confirm(screen);
    await waitFor(() => expect(screen.text()).toContain("Yeterli puanınız yok"));
    expect(screen.text()).toContain("Puan indirimi (10 puan)");
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
