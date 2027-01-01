import { createElement } from "react";
import Notifications from "@/app/bildirimler";
import { BrandLogo } from "@/features/catalog/brand-logo";
import { api } from "@/lib/api";
import { press, render, waitFor } from "../support/render";

const mockPush = jest.fn();

jest.mock("expo-router", () => {
  const router = { push: (path: string) => mockPush(path) };
  return { Redirect: () => null, Stack: { Screen: () => null }, useRouter: () => router };
});
jest.mock("@/features/auth/session", () => {
  const user = { id: "u1" };
  return { useSession: () => ({ hazir: true, kullanici: user }) };
});
jest.mock("@/components/toast", () => {
  const toast = jest.fn();
  return { useToast: () => toast };
});
jest.mock("@/lib/api", () => ({ ...jest.requireActual("@/lib/api"), api: Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn() }) }));

const { get, post } = api as unknown as Record<"get" | "post", jest.Mock>;

jest.setTimeout(30_000);
beforeEach(() => jest.clearAllMocks());

describe("brand initials", () => {
  it.each([
    ["Asus", "AS"],
    ["Samsung", "SA"],
    ["seasonic", "SE"],
    ["Cooler Master", "CM"],
  ])("%s without a logo shows %s", async (name, initials) => {
    const screen = await render(createElement(BrandLogo, { ad: name }));
    expect(screen.text()).toBe(initials);
  });
});

describe("notifications", () => {
  const tap = async (url: string) => {
    post.mockResolvedValue({});
    get.mockResolvedValue({ unread: 1, items: [{ id: "n1", title: "Bildirim başlığı", url, createdAt: "2026-12-01T10:00:00Z" }] });
    const screen = await render(createElement(Notifications));
    await waitFor(() => expect(screen.button("Bildirim başlığı")).toBeDefined());
    await press(screen.button("Bildirim başlığı"));
  };

  // Every customer address the server writes into a notification.
  it.each([
    ["/hesabim/talepler", "/talepler"],
    ["/hesabim/ayarlar", "/ayarlar"],
    ["/hesabim/guvenlik", "/guvenlik"],
    ["/hesabim/magaza-basvurusu", "/magaza-basvurusu"],
    ["/hesabim/siparisler", "/siparisler"],
    ["/hesabim/siparisler/PZ-2026-000001", "/siparisler/PZ-2026-000001"],
    ["/hesabim", "/siparisler"],
    ["/hesabim/favoriler", "/favoriler"],
    ["/destek", "/destek"],
    ["/urunler/shop/mouse#sorular", "/urun/shop/mouse"],
  ])("%s opens %s", async (url, route) => {
    await tap(url);
    expect(mockPush).toHaveBeenCalledWith(route);
  });

  it("only marks a store panel notification as read", async () => {
    await tap("/magaza/s1/siparisler/PZ-2026-000001");
    expect(post).toHaveBeenCalledWith("/me/notifications/n1/read");
    expect(mockPush).not.toHaveBeenCalled();
  });
});
