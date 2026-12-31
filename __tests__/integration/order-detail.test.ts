import { createElement } from "react";
import { OrderDetail, type Order } from "@/features/orders/order-detail";
import { render } from "../support/render";

jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));
jest.mock("@/components/copyable-value", () => ({ CopyableValue: () => null }));

const order = (changes: Partial<Order> = {}, pack: Partial<Order["packages"][number]> = {}): Order => ({
  id: "o1",
  orderNumber: "PZ-2026-000001",
  status: "paid",
  placedAt: "2026-12-01T10:00:00Z",
  total: { cents: 7000 },
  packages: [
    {
      id: "pk1",
      storeName: "Shop",
      status: "pending",
      subtotal: { cents: 10000 },
      items: [{ productId: "p1", name: "Mouse", quantity: 1, unitPrice: { cents: 10000 }, lineTotal: { cents: 10000 } }],
      ...pack,
    },
  ],
  ...changes,
});

jest.setTimeout(30_000);

describe("order detail", () => {
  it("explains the difference between the items and the total", async () => {
    const siparis = order(
      { discount: { cents: 2000 }, loyaltyDiscount: { cents: 1000 }, loyaltyPointsUsed: 20 },
      { discount: { cents: 2000 }, couponCode: "YILBASI" },
    );
    const text = (await render(createElement(OrderDetail, { siparis }))).text();
    expect(text).toContain("Kupon indirimi −₺20,00");
    expect(text).toContain("Puan indirimi −₺10,00 (20 puan)");
    expect(text).toContain("Kupon YILBASI · −₺20,00");
  });

  it("shows no discount line when there is none", async () => {
    const siparis = order({ discount: { cents: 0 }, loyaltyDiscount: { cents: 0 }, loyaltyPointsUsed: 0 }, { discount: { cents: 0 }, couponCode: null });
    const text = (await render(createElement(OrderDetail, { siparis }))).text();
    expect(text).not.toContain("indirimi");
    expect(text).not.toContain("Kupon");
  });
});
