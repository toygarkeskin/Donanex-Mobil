import { createElement } from "react";
import Settings from "@/app/ayarlar";
import { api } from "@/lib/api";
import { press, render, type, waitFor } from "../support/render";

const mockReplace = jest.fn();
const mockSignOut = jest.fn(async () => {});
const mockRefresh = jest.fn(async () => {});

jest.mock("expo-router", () => ({ Redirect: () => null, useRouter: () => ({ replace: mockReplace }) }));
jest.mock("expo-file-system", () => ({ File: class {}, Paths: { cache: "" } }));
jest.mock("expo-sharing", () => ({ isAvailableAsync: jest.fn(), shareAsync: jest.fn() }));
jest.mock("@/features/auth/session", () => {
  const user = { fullName: "Ada Test", phone: "", email: "a@test.example", emailVerified: true };
  const session = { kullanici: user, hazir: true, yenile: () => mockRefresh(), cikis: () => mockSignOut() };
  return { useSession: () => session };
});
jest.mock("@/components/toast", () => ({ useToast: () => jest.fn() }));
jest.mock("@/features/account/notification-preferences", () => ({ NotificationPreferences: () => null }));
jest.mock("@/features/auth/recovery-codes", () => ({ RecoveryCodes: () => null }));
jest.mock("@/lib/api", () => ({ api: Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn(), put: jest.fn() }) }));

const { get, post, put } = api as unknown as Record<"get" | "post" | "put", jest.Mock>;
const open = () => render(createElement(Settings));

async function changePassword(screen: Awaited<ReturnType<typeof open>>, repeat: string) {
  await type(screen.labelled("Mevcut parola"), "eski123456");
  await type(screen.labelled("Yeni parola"), "yeni123456");
  await type(screen.labelled("Yeni parola (tekrar)"), repeat);
  await press(screen.button("Parolayı değiştir"));
}

jest.setTimeout(30_000);
beforeEach(() => {
  jest.clearAllMocks();
  get.mockResolvedValue({ passkeyCount: 0, trustedDeviceCount: 0 });
  put.mockResolvedValue({});
  post.mockResolvedValue({});
});

describe("account settings", () => {
  it("saves the profile and reads the account again", async () => {
    const screen = await open();
    await type(screen.labelled("Telefon"), "5550000000");
    await press(screen.button("Bilgilerimi kaydet"));
    expect(put).toHaveBeenCalledWith("/me/profile", { fullName: "Ada Test", phone: "5550000000" });
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("does not send a password that was not repeated correctly", async () => {
    const screen = await open();
    await changePassword(screen, "baska123456");
    expect(put).not.toHaveBeenCalled();
    expect(screen.text()).toContain("aynı değil");
  });

  it("signs out after a password change, because the server revokes every session", async () => {
    const screen = await open();
    await changePassword(screen, "yeni123456");
    expect(put).toHaveBeenCalledWith("/me/password", { currentPassword: "eski123456", newPassword: "yeni123456" });
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/giris"));
    expect(mockSignOut).toHaveBeenCalled();
  });

  it("deletes the account only after the confirmation text is typed", async () => {
    const screen = await open();
    await press(screen.button("Hesabımı silmek istiyorum"));
    // The password card has a field with the same label; the deletion one is last.
    await type(screen.lastLabelled("Mevcut parola"), "eski123456");
    await press(screen.button("Hesabımı kalıcı olarak sil"));
    expect(post).not.toHaveBeenCalled();

    await type(screen.labelled('Onaylamak için "HESABIMI SİL" yazın'), "HESABIMI SİL");
    await press(screen.button("Hesabımı kalıcı olarak sil"));
    expect(post).toHaveBeenCalledWith("/me/delete-account", { currentPassword: "eski123456", confirm: "HESABIMI SİL" });
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/"));
    expect(mockSignOut).toHaveBeenCalled();
  });
});
