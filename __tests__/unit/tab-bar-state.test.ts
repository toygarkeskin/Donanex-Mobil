import { act } from "react";
import { expandTabBar, followScroll, useTabBarMinimized } from "@/components/tab-bar-state";
import { renderHook } from "../support/render";

const scroll = (y: number) =>
  act(async () =>
    followScroll({
      nativeEvent: { contentOffset: { x: 0, y }, contentSize: { width: 390, height: 2000 }, layoutMeasurement: { width: 390, height: 700 } },
    } as never),
  );

describe("tab bar minimizing", () => {
  beforeEach(() => expandTabBar());

  it("shrinks when scrolling down and opens when scrolling up", async () => {
    const { result } = await renderHook(() => useTabBarMinimized());
    await scroll(200);
    expect(result.current).toBe(true);
    await scroll(150);
    expect(result.current).toBe(false);
  });

  it("ignores jitter but adds up a slow scroll", async () => {
    const { result } = await renderHook(() => useTabBarMinimized());
    await scroll(200);
    await scroll(195);
    expect(result.current).toBe(true);
    await scroll(189);
    expect(result.current).toBe(false);
  });

  it("stays small during the bounce at the end and opens at the top", async () => {
    const { result } = await renderHook(() => useTabBarMinimized());
    await scroll(1200);
    await scroll(1340);
    await scroll(1300);
    expect(result.current).toBe(true);
    await scroll(0);
    expect(result.current).toBe(false);
  });
});
