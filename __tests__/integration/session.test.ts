import { act, createElement, type ReactNode } from "react";
import { renderHook, waitFor } from "../support/render";
import { SessionProvider, useSession } from "@/features/auth/session";
import { api, bindRefresher } from "@/lib/api";
import { refreshTokens } from "@/features/auth/oauth";
import { writeRefreshToken } from "@/features/auth/token-store";
import { deleteDataExports } from "@/features/account/data-export";

let mockServer = "https://a.example";
jest.mock("@/lib/server", () => ({ getServerUrl: () => mockServer }));
jest.mock("@/lib/api", () => ({
  api: Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn() }),
  ApiError: class extends Error {},
  setAccessToken: jest.fn(),
  clearGuestCartId: jest.fn(),
  bindRefresher: jest.fn(),
}));
jest.mock("@/features/auth/oauth", () => ({ startSignIn: jest.fn(), refreshTokens: jest.fn(), exchangeCode: jest.fn(), readAuthorizationCode: jest.fn() }));
jest.mock("@/features/auth/token-store", () => ({
  cleanUpAfterReinstall: jest.fn(async () => {}),
  readRefreshToken: jest.fn(async () => "token-of-a"),
  writeRefreshToken: jest.fn(async () => {}),
  deleteRefreshToken: jest.fn(async () => {}),
}));
jest.mock("@/features/account/data-export", () => ({ deleteDataExports: jest.fn() }));

const wrapper = ({ children }: { children: ReactNode }) => createElement(SessionProvider, null, children);

beforeEach(() => {
  jest.clearAllMocks();
  mockServer = "https://a.example";
  (api.get as jest.Mock).mockResolvedValue({ id: "u1", email: "a@x.test", fullName: "A" });
});

describe("session", () => {
  it("stores a rotated token under the server that issued it, even if the address changed meanwhile", async () => {
    let answer!: (value: unknown) => void;
    (refreshTokens as jest.Mock).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    await renderHook(() => useSession(), { wrapper });
    await waitFor(() => expect(refreshTokens).toHaveBeenCalledWith("token-of-a"));

    mockServer = "https://b.example";
    await act(async () => answer({ access_token: "a2", refresh_token: "r2" }));

    await waitFor(() => expect(writeRefreshToken).toHaveBeenCalled());
    expect(writeRefreshToken).toHaveBeenCalledWith("https://a.example", "r2");
    expect(writeRefreshToken).not.toHaveBeenCalledWith("https://b.example", expect.anything());
  });

  it("removes exported personal data when the server ends the session", async () => {
    (refreshTokens as jest.Mock).mockResolvedValue({ access_token: "a1" });
    const { result } = await renderHook(() => useSession(), { wrapper });
    await waitFor(() => expect(result.current.kullanici?.id).toBe("u1"));

    const sessionLost = (bindRefresher as jest.Mock).mock.calls[0][1] as () => void;
    await act(async () => sessionLost());

    expect(result.current.kullanici).toBeNull();
    expect(deleteDataExports).toHaveBeenCalled();
  });
});
