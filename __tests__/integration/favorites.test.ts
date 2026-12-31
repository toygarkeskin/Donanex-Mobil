import { createElement, useState } from "react";
import { act } from "react";
import Favorites from "@/app/favoriler";
import { FavoritesProvider } from "@/features/catalog/favorites";
import { api } from "@/lib/api";
import { press, render, waitFor } from "../support/render";

const mockUser = { id: "u1" };

jest.mock("expo-router", () => {
  const react = jest.requireActual("react");
  const router = { push: jest.fn() };
  return {
    Redirect: () => null,
    useRouter: () => router,
    useFocusEffect: (effect: () => void) => react.useEffect(effect, [effect]),
  };
});
jest.mock("@/features/auth/session", () => ({ useSession: () => ({ hazir: true, kullanici: mockUser }) }));
jest.mock("@/components/toast", () => {
  const toast = jest.fn();
  return { useToast: () => toast };
});
jest.mock("@/features/catalog/product-card", () => {
  const react = jest.requireActual("react");
  const { Text } = jest.requireActual("react-native");
  return { ProductCard: ({ urun }: { urun: { name: string } }) => react.createElement(Text, null, urun.name) };
});
jest.mock("@/lib/api", () => ({ api: Object.assign(jest.fn(), { get: jest.fn(), put: jest.fn(), delete: jest.fn() }) }));

const { get } = api as unknown as Record<"get", jest.Mock>;

jest.setTimeout(30_000);
beforeEach(() => jest.clearAllMocks());

/** The provider loads at app start; the screen is opened later. */
async function openScreenAfterStart() {
  let open = () => {};
  function App() {
    const [visible, setVisible] = useState(false);
    open = () => setVisible(true);
    return createElement(FavoritesProvider, null, visible ? createElement(Favorites) : null);
  }
  const screen = await render(createElement(App));
  return { screen, open: () => act(async () => open()) };
}

describe("favourites screen", () => {
  it("shows a favourite added elsewhere since the app started", async () => {
    get.mockResolvedValue({ items: [{ id: "a", name: "Ekran kartı" }] });
    const { screen, open } = await openScreenAfterStart();
    get.mockResolvedValue({
      items: [
        { id: "a", name: "Ekran kartı" },
        { id: "b", name: "Klavye" },
      ],
    });
    await open();
    await waitFor(() => expect(screen.text()).toContain("Klavye"));
    expect(screen.text()).toContain("Ekran kartı");
  });

  it("offers a retry when the list cannot be loaded", async () => {
    get.mockRejectedValue(new Error("Ağ yok."));
    const { screen, open } = await openScreenAfterStart();
    await open();
    await waitFor(() => expect(screen.text()).toContain("Favoriler yüklenemedi"));
    get.mockResolvedValue({ items: [{ id: "a", name: "Ekran kartı" }] });
    await press(screen.button("Tekrar dene"));
    await waitFor(() => expect(screen.text()).toContain("Ekran kartı"));
  });

  it("shows the list even when loading at app start failed", async () => {
    get.mockRejectedValue(new Error("Ağ yok."));
    const { screen, open } = await openScreenAfterStart();
    get.mockResolvedValue({ items: [{ id: "a", name: "Ekran kartı" }] });
    await open();
    await waitFor(() => expect(screen.text()).toContain("Ekran kartı"));
  });
});
