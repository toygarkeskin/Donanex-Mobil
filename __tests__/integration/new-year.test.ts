import { act, createElement, Fragment } from "react";
import { AccessibilityInfo, AppState } from "react-native";
import Home from "@/app/(sekmeler)/index";
import { NewYearSnow, NewYearSnowCap } from "@/features/new-year/decorations";
import { NewYearProvider, parseNewYear, useNewYear } from "@/features/new-year/new-year";
import { ApiError, api } from "@/lib/api";
import { press, render, renderHook } from "../support/render";

let mockServer = "https://a.example";

jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual("react");
  const router = { push: jest.fn(), navigate: jest.fn() };
  return { useRouter: () => router, useFocusEffect: (effect: () => void) => useEffect(effect, [effect]) };
});
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock("@/components/tab-bar", () => ({ useTabBarSpace: () => 80 }));
jest.mock("@/components/toast", () => {
  const toast = jest.fn();
  return { useToast: () => toast };
});
jest.mock("@/features/catalog/product-card", () => ({ ProductCard: () => null }));
jest.mock("@/features/catalog/home-slider", () => ({ HomeSlider: () => null }));
jest.mock("@/features/auth/session", () => ({ useSession: () => ({ kullanici: null, hazir: true }) }));
jest.mock("@/lib/server", () => ({ getServerUrl: () => mockServer, imageSource: () => undefined }));
jest.mock("@/lib/api", () => ({
  ...jest.requireActual("@/lib/api"),
  api: Object.assign(jest.fn(), { get: jest.fn() }),
}));

const get = (api as unknown as { get: jest.Mock }).get;
const on = { key: "newyear", data: { message: "Mutlu yıllar!", snow: true, endsOn: null }, updatedAt: "2026-12-29T00:00:00Z" };
const off = { key: "newyear", data: null, updatedAt: null };
const DECORATIONS = ["new-year-banner", "new-year-lights", "new-year-hat", "new-year-snow", "new-year-snow-cap"];

/** Answers the setting request with `setting`; every other list is empty. */
function serve(setting: () => unknown) {
  get.mockImplementation(async (path: string) => (path === "/site-settings/newyear" ? setting() : { items: [] }));
}
const fail = (status: number) => () => {
  throw new ApiError("x", status);
};
const settingCalls = () => get.mock.calls.filter(([path]) => path === "/site-settings/newyear").length;

const screenWith = (withProvider: boolean) => {
  const app = createElement(Fragment, null, createElement(Home), createElement(NewYearSnowCap, { yaricap: 32 }), createElement(NewYearSnow));
  return withProvider ? createElement(NewYearProvider, null, app) : app;
};

let appState: (state: string) => void = () => {};
let reduceMotion = false;

jest.setTimeout(60_000);
beforeEach(() => {
  jest.useFakeTimers();
  mockServer = "https://a.example";
  reduceMotion = false;
  get.mockReset();
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockImplementation(async () => reduceMotion);
  jest.spyOn(AppState, "addEventListener").mockImplementation((_type, listener) => {
    appState = listener as (state: string) => void;
    return { remove: jest.fn() } as unknown as ReturnType<typeof AppState.addEventListener>;
  });
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("home screen", () => {
  it("shows the panel's message and every decoration while the setting is on", async () => {
    serve(() => on);
    const screen = await render(screenWith(true));
    expect(screen.text()).toContain("Mutlu yıllar!");
    for (const id of DECORATIONS) expect(screen.byTestId(id)).toBeDefined();
  });

  it.each([
    ["is off", () => off],
    ["cannot be read", fail(0)],
    ["fails on the server", fail(500)],
    ["is unknown to an older server", fail(400)],
    ["has an unexpected shape", () => ({ data: { message: 5 } })],
  ])("looks exactly as without the feature when the setting %s", async (_name, setting) => {
    serve(setting);
    const plain = await render(screenWith(false));
    const screen = await render(screenWith(true));
    expect(settingCalls()).toBe(1);
    expect(screen.text()).toBe(plain.text());
    for (const id of DECORATIONS) expect(screen.byTestId(id)).toBeUndefined();
  });

  it("leaves nothing behind when the setting is switched off", async () => {
    let setting: unknown = on;
    serve(() => setting);
    const screen = await render(screenWith(true));
    expect(screen.byTestId("new-year-banner")).toBeDefined();
    setting = off;
    await act(async () => jest.advanceTimersByTimeAsync(60_000));
    for (const id of DECORATIONS) expect(screen.byTestId(id)).toBeUndefined();
  });

  it("draws no snow when the panel turned the snow off", async () => {
    serve(() => ({ data: { message: "İyi seneler", snow: false } }));
    const screen = await render(screenWith(true));
    expect(screen.byTestId("new-year-banner")).toBeDefined();
    expect(screen.byTestId("new-year-snow")).toBeUndefined();
  });

  it("does not move anything with reduce motion on, and needs no stop button", async () => {
    reduceMotion = true;
    serve(() => on);
    const screen = await render(screenWith(true));
    expect(screen.byTestId("new-year-lights")).toBeDefined();
    expect(screen.byTestId("new-year-snow")).toBeUndefined();
    expect(screen.button("Süsleri")).toBeUndefined();
  });

  it("stops and restarts the snow from the banner", async () => {
    serve(() => on);
    const screen = await render(screenWith(true));
    await press(screen.button("Süsleri durdur"));
    expect(screen.byTestId("new-year-snow")).toBeUndefined();
    expect(screen.byTestId("new-year-banner")).toBeDefined();
    await press(screen.button("Süsleri oynat"));
    expect(screen.byTestId("new-year-snow")).toBeDefined();
  });

  it("never catches touches and is hidden from screen readers, except the message", async () => {
    serve(() => on);
    const screen = await render(screenWith(true));
    for (const id of DECORATIONS.filter((d) => d !== "new-year-banner")) {
      const node = screen.byTestId(id);
      expect(node?.props.pointerEvents).toBe("none");
      expect(node?.props.accessibilityElementsHidden).toBe(true);
      expect(node?.props.importantForAccessibility).toBe("no-hide-descendants");
    }
  });
});

describe("reading the setting", () => {
  const hook = () => renderHook(() => useNewYear(), { wrapper: NewYearProvider });

  it("keeps the last known state through a temporary failure", async () => {
    serve(() => on);
    const { result } = await hook();
    serve(fail(0));
    await act(async () => result.current.yenile());
    expect(result.current.ayar).toEqual({ mesaj: "Mutlu yıllar!", kar: true });
  });

  it("returns to normal when another server cannot be read", async () => {
    serve(() => on);
    const { result } = await hook();
    mockServer = "https://b.example";
    serve(fail(0));
    await act(async () => result.current.yenile());
    expect(result.current.ayar).toBeNull();
  });

  it("ignores an answer that arrives after a newer one", async () => {
    serve(() => off);
    const { result } = await hook();
    let answerLate: (value: unknown) => void = () => {};
    serve(() => new Promise((resolve) => (answerLate = resolve)));
    const late = result.current.yenile();
    serve(() => off);
    await act(async () => result.current.yenile());
    await act(async () => {
      answerLate(on);
      await late;
    });
    expect(result.current.ayar).toBeNull();
  });

  it("asks nothing in the background and asks again on return", async () => {
    serve(() => off);
    await hook();
    const before = settingCalls();
    act(() => appState("background"));
    await act(async () => jest.advanceTimersByTimeAsync(180_000));
    expect(settingCalls()).toBe(before);
    await act(async () => appState("active"));
    expect(settingCalls()).toBe(before + 1);
  });

  it("treats anything but a published message as off", () => {
    expect(parseNewYear(on)).toEqual({ mesaj: "Mutlu yıllar!", kar: true });
    for (const bad of [null, undefined, "x", {}, off, { data: { message: " " } }, { data: { snow: true } }]) expect(parseNewYear(bad)).toBeNull();
  });
});
