import { act } from "react";
import { renderHook } from "../support/render";
import { usePaginatedList } from "@/hooks/use-paginated-list";

const page = (no: number, ids: string[], pages = 3) => ({ items: ids.map((id) => ({ id })), page: no, pages });
const ids = (list: { id: string }[] | null) => list?.map((x) => x.id) ?? null;

describe("paginated list", () => {
  it("appends the next page once and without duplicates", async () => {
    const fetchPage = jest.fn(async (no: number) => (no === 1 ? page(1, ["a", "b"]) : page(2, ["b", "c"])));
    const { result } = await renderHook(() => usePaginatedList(fetchPage));
    await act(() => result.current.yenile());
    await act(async () => {
      await Promise.all([result.current.devami(), result.current.devami()]);
    });
    expect(ids(result.current.liste)).toEqual(["a", "b", "c"]);
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  it("ignores the late answer of a previous filter", async () => {
    let release: (value: ReturnType<typeof page>) => void = () => {};
    const slow = jest.fn(() => new Promise<ReturnType<typeof page>>((resolve) => (release = resolve)));
    const fast = jest.fn(async () => page(1, ["new"]));
    const { result, rerender } = await renderHook((props: { get: typeof fast }) => usePaginatedList(props.get), {
      initialProps: { get: slow as unknown as typeof fast },
    });
    let first: Promise<void> = Promise.resolve();
    await act(async () => {
      first = result.current.yenile();
    });
    await rerender({ get: fast });
    await act(() => result.current.yenile());
    await act(async () => {
      release(page(1, ["old"]));
      await first;
    });
    expect(ids(result.current.liste)).toEqual(["new"]);
  });

  it("keeps the list and retries only the page that failed", async () => {
    const fetchPage = jest
      .fn()
      .mockResolvedValueOnce(page(1, ["a"]))
      .mockRejectedValueOnce(new Error("kopuk"))
      .mockResolvedValueOnce(page(2, ["b"]));
    const { result } = await renderHook(() => usePaginatedList(fetchPage));
    await act(() => result.current.yenile());
    await act(() => result.current.devami());
    expect(result.current.hata).toBe("kopuk");
    expect(ids(result.current.liste)).toEqual(["a"]);
    await act(async () => result.current.tekrarDene());
    expect(ids(result.current.liste)).toEqual(["a", "b"]);
    expect(fetchPage).toHaveBeenLastCalledWith(2);
  });
});
