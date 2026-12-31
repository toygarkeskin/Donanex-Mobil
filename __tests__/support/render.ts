/*
 * A few rendering helpers on top of `test-renderer`.
 *
 * @testing-library/react-native would do this too, but expo-router lists it as
 * an optional peer, so installing it makes npm record the whole Jest tree as a
 * runtime dependency.
 */
import { act, createElement, type ComponentType, type ReactElement, type ReactNode } from "react";
import { createRoot } from "test-renderer";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Unmount after each test so timers and effects do not outlive the environment.
const mounted: ReturnType<typeof createRoot>[] = [];
afterEach(async () => {
  await act(async () => mounted.splice(0).forEach((root) => root.unmount()));
});

function mount() {
  const root = createRoot();
  mounted.push(root);
  return root;
}

type HostNode = { type: unknown; props: Record<string, any>; children: (HostNode | string)[]; parent: HostNode | null };

export async function render(element: ReactElement) {
  const root = mount();
  await act(async () => root.render(element));

  const all = (node: HostNode): HostNode[] => [node, ...node.children.flatMap((c) => (typeof c === "string" ? [] : all(c)))];
  const nodes = () => all(root.container as unknown as HostNode);
  const textOf = (node: HostNode): string => node.children.map((c) => (typeof c === "string" ? c : textOf(c))).join("");

  return {
    rerender: (next: ReactElement) => act(async () => root.render(next)),
    /** The button whose label contains `label`, or `undefined`. */
    button: (label: string) => nodes().find((n) => n.props.accessibilityRole === "button" && textOf(n).includes(label)),
    /** The link whose text contains `label`, or `undefined`. */
    link: (label: string) => nodes().find((n) => n.props.accessibilityRole === "link" && textOf(n).includes(label)),
    /** The first node with this accessibility label: inputs and icon buttons. */
    labelled: (label: string) => nodes().find((n) => n.props.accessibilityLabel === label && typeof n.type === "string"),
    lastLabelled: (label: string) => nodes().filter((n) => n.props.accessibilityLabel === label && typeof n.type === "string").pop(),
    /** The radio button showing exactly `label`. */
    radio: (label: string) => nodes().find((n) => n.props.accessibilityRole === "radio" && textOf(n) === label),
    byTestId: (id: string) => nodes().find((n) => n.props.testID === id),
    /** Scrolls the outermost scroll view to `y`. */
    scrollTo: (y: number) =>
      act(async () => {
        nodes()
          .find((n) => typeof n.props.onScroll === "function")
          ?.props.onScroll({ nativeEvent: { contentOffset: { x: 0, y } } });
      }),
    /**
     * Scrolls a list far enough to ask for the next page. Like a device, it reports the content length and
     * more than one scroll event: the first only lets the list work out which rows are on the screen.
     */
    scrollToEnd: async () => {
      for (const y of [1200, 1300]) {
        await act(async () => {
          const list = nodes().find((n) => typeof n.props.onScroll === "function");
          if (!list) throw new Error("nothing to scroll");
          list.props.onContentSizeChange(390, 2000);
          list.props.onScroll({
            timeStamp: Date.now(),
            nativeEvent: { contentOffset: { x: 0, y }, contentSize: { width: 390, height: 2000 }, layoutMeasurement: { width: 390, height: 700 } },
          });
          await new Promise((resolve) => setTimeout(resolve, 100));
        });
      }
    },
    /** Pulls the list down to refresh it. */
    pullToRefresh: () =>
      act(async () => {
        const list = nodes().find((n) => typeof n.props.onRefresh === "function" || n.props.refreshControl);
        if (!list) throw new Error("nothing to refresh");
        await (list.props.onRefresh ?? list.props.refreshControl.props.onRefresh)();
      }),
    busyButton: () => nodes().find((n) => n.props.accessibilityState?.busy === true),
    text: () => textOf(root.container as unknown as HostNode),
  };
}

/** Presses a button the way a tap does: a disabled button does nothing. */
export async function press(node: HostNode | undefined) {
  if (!node) throw new Error("no such button");
  const target = {};
  await act(async () => {
    node.props.onClick?.({ currentTarget: target, target, nativeEvent: {}, stopPropagation() {}, persist() {} });
  });
}

export async function renderHook<Result, Props = undefined>(
  useHook: (props: Props) => Result,
  options: { initialProps?: Props; wrapper?: ComponentType<{ children: ReactNode }> } = {},
) {
  const result = {} as { current: Result };
  const Probe = ({ props }: { props: Props }) => {
    result.current = useHook(props);
    return null;
  };
  const tree = (props: Props) => {
    const probe = createElement(Probe, { props });
    return options.wrapper ? createElement(options.wrapper, null, probe) : probe;
  };

  const root = mount();
  let last = options.initialProps as Props;
  await act(async () => root.render(tree(last)));
  return {
    result,
    rerender: async (props: Props = last) => {
      last = props;
      await act(async () => root.render(tree(props)));
    },
  };
}

/** Types into an input, replacing what was there. */
export async function type(node: HostNode | undefined, text: string) {
  if (!node) throw new Error("no such input");
  await act(async () => {
    if (node.props.onChangeText) node.props.onChangeText(text);
    else node.props.onChange?.({ nativeEvent: { text, eventCount: 1 } });
  });
}

/** Retries `check` while letting pending state updates flush. */
export async function waitFor(check: () => void, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    try {
      check();
      return;
    } catch (error) {
      if (Date.now() > deadline) throw error;
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
      });
    }
  }
}
