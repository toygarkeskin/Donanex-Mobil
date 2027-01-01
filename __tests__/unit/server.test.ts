import { getDefaultServerUrl, getServerUrl, imageSource, loadServerUrl, setServerUrl } from "@/lib/server";

const mockStore = new Map<string, string>();
jest.mock("@/lib/storage", () => ({
  STORAGE_KEYS: { sunucu: "server" },
  settingsStore: {
    get: jest.fn(async (k: string) => mockStore.get(k) ?? null),
    set: jest.fn(async (k: string, v: string) => void mockStore.set(k, v)),
    del: jest.fn(async (k: string) => void mockStore.delete(k)),
  },
}));

beforeEach(() => mockStore.clear());

describe("server switching", () => {
  it("saves a valid address and returns to the default when cleared", async () => {
    await expect(setServerUrl("https://shop.example.com/")).resolves.toBe("https://shop.example.com");
    expect(getServerUrl()).toBe("https://shop.example.com");
    await expect(setServerUrl(null)).resolves.toBe(getDefaultServerUrl());
    expect(mockStore.size).toBe(0);
  });

  it("rejects an unsafe address without saving it", async () => {
    await expect(setServerUrl("http://shop.example.com")).rejects.toThrow();
    expect(mockStore.size).toBe(0);
  });

  it("drops a stored address that is no longer accepted", async () => {
    mockStore.set("server", "http://shop.example.com");
    await expect(loadServerUrl()).resolves.toBe(getDefaultServerUrl());
    expect(mockStore.size).toBe(0);
  });

  it("ignores and refuses another address in a store build", async () => {
    const globals = globalThis as unknown as { __DEV__: boolean };
    mockStore.set("server", "https://evil.example.com");
    globals.__DEV__ = false;
    try {
      await expect(loadServerUrl()).resolves.toBe(getDefaultServerUrl());
      await expect(setServerUrl("https://evil.example.com")).rejects.toThrow("değiştirilemez");
      process.env.EXPO_PUBLIC_ALLOW_SERVER_CHANGE = "1";
      await expect(loadServerUrl()).resolves.toBe("https://evil.example.com");
    } finally {
      delete process.env.EXPO_PUBLIC_ALLOW_SERVER_CHANGE;
      globals.__DEV__ = true;
    }
  });

  it("completes relative image paths with the server", async () => {
    await setServerUrl("https://shop.example.com");
    expect(imageSource("/yuklenen/a.jpg")).toBe("https://shop.example.com/yuklenen/a.jpg");
    expect(imageSource("https://cdn.example.com/b.jpg")).toBe("https://cdn.example.com/b.jpg");
    expect(imageSource(null)).toBeUndefined();
  });
});
