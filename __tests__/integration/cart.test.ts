import { act, createElement, type ReactNode } from "react";
import { renderHook, waitFor } from "../support/render";
import { CartProvider, useCart } from "@/features/cart/cart";
import { api } from "@/lib/api";

let mockUser: { id: string } | null = null;
jest.mock("@/features/auth/session", () => ({ useSession: () => ({ hazir: true, kullanici: mockUser }) }));
jest.mock("@/lib/api", () => ({ api: Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() }) }));

const mocked = api as unknown as Record<"get" | "post" | "put" | "delete", jest.Mock>;
const cartOf = (itemCount: number) => ({ items: [], itemCount, subtotal: { cents: itemCount * 100 }, hasIssues: false, canCheckout: itemCount > 0 });
const wrapper = ({ children }: { children: ReactNode }) => createElement(CartProvider, null, children);

beforeEach(() => {
  jest.resetAllMocks();
  mockUser = null;
});

describe("cart", () => {
  it("shows what the server returns after every change", async () => {
    mocked.get.mockResolvedValue(cartOf(0));
    mocked.post.mockResolvedValue(cartOf(2));
    mocked.put.mockResolvedValue(cartOf(3));
    mocked.delete.mockResolvedValue(cartOf(0));
    const { result } = await renderHook(() => useCart(), { wrapper });
    await waitFor(() => expect(result.current.yuklendi).toBe(true));

    await act(() => result.current.ekle("p1", 2));
    expect(mocked.post).toHaveBeenCalledWith("/cart/items", { productId: "p1", quantity: 2 });
    expect(result.current.itemCount).toBe(2);

    await act(() => result.current.adetDegistir("p1", 3));
    expect(mocked.put).toHaveBeenCalledWith("/cart/items/p1", { quantity: 3 });
    expect(result.current.subtotal).toEqual({ cents: 300 });

    await act(() => result.current.cikar("p1"));
    expect(result.current.itemCount).toBe(0);
  });

  it("reports a failed load instead of an empty cart", async () => {
    mocked.get.mockRejectedValue(new Error("Sunucuya ulaşılamadı"));
    const { result } = await renderHook(() => useCart(), { wrapper });
    await waitFor(() => expect(result.current.hata).toBe("Sunucuya ulaşılamadı"));
  });

  it("reads the merged cart again after sign-in", async () => {
    mocked.get.mockResolvedValueOnce(cartOf(1)).mockResolvedValueOnce(cartOf(4));
    const { result, rerender } = await renderHook(() => useCart(), { wrapper });
    await waitFor(() => expect(result.current.itemCount).toBe(1));
    mockUser = { id: "u1" };
    await rerender();
    await waitFor(() => expect(result.current.itemCount).toBe(4));
  });

  it("drops the previous account's cart even when reloading fails after sign-out", async () => {
    mockUser = { id: "u1" };
    mocked.get.mockResolvedValueOnce(cartOf(3)).mockRejectedValueOnce(new Error("offline"));
    const { result, rerender } = await renderHook(() => useCart(), { wrapper });
    await waitFor(() => expect(result.current.itemCount).toBe(3));
    mockUser = null;
    await rerender();
    await waitFor(() => expect(result.current.hata).toBe("offline"));
    expect(result.current.itemCount).toBe(0);
    expect(result.current.subtotal).toBeNull();
  });
});
