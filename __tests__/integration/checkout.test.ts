import { createElement } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import Checkout from "@/app/odeme/index";
import { api, ApiError } from "@/lib/api";

const mockReplace = jest.fn();
const mockToast = jest.fn();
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
jest.mock("@/features/auth/session", () => ({ useSession: () => ({ kullanici: null }) }));
jest.mock("@/features/cart/cart", () => ({ useCart: () => mockCart }));
jest.mock("@/components/toast", () => ({ useToast: () => mockToast }));
jest.mock("@/lib/api", () => ({
  ...jest.requireActual("@/lib/api"),
  api: Object.assign(jest.fn(), { get: jest.fn() }),
}));

const send = api as unknown as jest.Mock;
const confirm = () => fireEvent.press(screen.getByText("Siparişi onayla"));

// The first render loads the whole UI tree; a cold run needs more than the default.
jest.setTimeout(30_000);
beforeEach(() => jest.clearAllMocks());

describe("checkout", () => {
  it("sends the shown total with an idempotency key and opens payment", async () => {
    send.mockResolvedValue({ orderId: "o1", orderNumber: "PZ-1", trackingCode: "kod" });
    await render(createElement(Checkout));
    await confirm();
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
    await render(createElement(Checkout));
    await confirm();
    await waitFor(() => expect(mockCart.yukle).toHaveBeenCalled());
    expect(await screen.findByText(/fiyatı değişti/)).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalled();

    await confirm();
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/odeme/o2"));
    expect(send.mock.calls[1][1].basliklar).toEqual(send.mock.calls[0][1].basliklar);
  });

  it("does not send a second order while one is in flight", async () => {
    let finish: (order: object) => void = () => {};
    send.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    await render(createElement(Checkout));
    const first = confirm(); // settles only when the order request does
    const button = await screen.findByRole("button", { busy: true });
    await fireEvent.press(button);
    expect(send).toHaveBeenCalledTimes(1);
    finish({ orderId: "o3", orderNumber: "PZ-3" });
    await first;
  });
});
