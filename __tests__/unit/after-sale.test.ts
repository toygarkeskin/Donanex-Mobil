import { canOpenReturn, canOpenWarranty, returnableQuantity, warrantyQuantity } from "@/lib/format";
import { getPlacedOrder, rememberPlacedOrder } from "@/features/orders/placed-order";

const NOW = Date.parse("2026-12-01T12:00:00Z");
const open = "2026-12-10T00:00:00Z";
const closed = "2026-11-01T00:00:00Z";
const request = (status: string, quantity: number) => ({
  id: "r", reference: "IADE-1", status, reason: "other", note: null, storeNote: null, refund: null,
  createdAt: open, items: [{ productId: "p", name: "Ürün", quantity, condition: null }],
});
const pack = { status: "delivered", returnableUntil: open, warrantyUntil: open, items: [{ productId: "p", quantity: 3 }] };

describe("returns", () => {
  it("counts only requests that were not rejected", () => {
    const returns = [request("completed", 1), request("rejected", 2)];
    expect(returnableQuantity({ ...pack, returns }, "p")).toBe(2);
    expect(returnableQuantity(pack, "other")).toBe(0);
  });

  it("is closed before delivery, after the deadline and while a request is open", () => {
    expect(canOpenReturn(pack, NOW)).toBe(true);
    expect(canOpenReturn({ ...pack, status: "shipped" }, NOW)).toBe(false);
    expect(canOpenReturn({ ...pack, returnableUntil: closed }, NOW)).toBe(false);
    expect(canOpenReturn({ ...pack, returns: [request("requested", 1)] }, NOW)).toBe(false);
  });
});

describe("warranty", () => {
  const claim = (status: string, quantity: number) => ({
    id: "w", reference: "GAR-1", status, resolution: null, productId: "p", productName: "Ürün",
    quantity, description: "x", storeNote: null, refund: null, createdAt: open,
  });

  it("subtracts completed returns and open claims", () => {
    const p = { ...pack, returns: [request("completed", 1)], warrantyClaims: [claim("approved", 1), claim("resolved", 1)] };
    expect(warrantyQuantity(p, "p")).toBe(1);
    expect(canOpenWarranty(p, NOW)).toBe(true);
  });

  it("is closed after it expires or when nothing is left", () => {
    expect(canOpenWarranty({ ...pack, warrantyUntil: closed }, NOW)).toBe(false);
    expect(canOpenWarranty({ ...pack, warrantyClaims: [claim("requested", 3)] }, NOW)).toBe(false);
  });
});

describe("placed order memory", () => {
  it("returns the tracking code only for the order that was placed", () => {
    rememberPlacedOrder({ orderId: "1", orderNumber: "PZ-1", trackingCode: "kod" });
    expect(getPlacedOrder("1")?.trackingCode).toBe("kod");
    expect(getPlacedOrder("2")).toBeNull();
  });
});
