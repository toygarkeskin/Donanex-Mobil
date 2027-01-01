import { createElement } from "react";
import Account from "@/app/(sekmeler)/hesap";
import ServerSetting from "@/app/sunucu";
import { render } from "../support/render";

const mockRedirect = jest.fn();
let mockAllowed = true;

jest.mock("expo-router", () => ({
  Redirect: ({ href }: { href: string }) => {
    mockRedirect(href);
    return null;
  },
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useFocusEffect: jest.fn(),
}));
jest.mock("expo-constants", () => ({ __esModule: true, default: { expoConfig: { version: "9.8.7" } } }));
jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));
jest.mock("@/components/tab-bar", () => ({ useTabBarSpace: () => 0 }));
jest.mock("@/components/toast", () => ({ useToast: () => jest.fn() }));
jest.mock("@/features/auth/session", () => ({ useSession: () => ({ kullanici: null, hazir: true, cikis: jest.fn() }) }));
jest.mock("@/features/cart/cart", () => ({ useCart: () => ({ yukle: jest.fn() }) }));
jest.mock("@/features/new-year/new-year", () => ({ useNewYear: () => ({ yenile: jest.fn() }) }));
jest.mock("@/lib/server", () => ({
  canChangeServer: () => mockAllowed,
  getServerUrl: () => "https://shop.example.com",
  getDefaultServerUrl: () => "https://shop.example.com",
}));

jest.setTimeout(30_000);
beforeEach(() => jest.clearAllMocks());

describe("server address setting", () => {
  it("is offered where the server may be changed", async () => {
    mockAllowed = true;
    expect((await render(createElement(Account))).text()).toContain("Sunucu adresi");
    expect((await render(createElement(ServerSetting))).button("Dene ve kaydet")).toBeDefined();
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  it("is hidden in a store build, also when opened from a link", async () => {
    mockAllowed = false;
    expect((await render(createElement(Account))).text()).not.toContain("Sunucu adresi");
    expect((await render(createElement(ServerSetting))).button("Dene ve kaydet")).toBeUndefined();
    expect(mockRedirect).toHaveBeenCalledWith("/hesap");
  });

  it("shows the version from the app settings", async () => {
    expect((await render(createElement(Account))).text()).toContain("Donanex Mobil 9.8.7");
  });
});
