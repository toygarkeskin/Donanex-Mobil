import { createElement } from "react";
import Giris from "@/app/giris";
import { RecoveryCodes } from "@/features/auth/recovery-codes";
import { api } from "@/lib/api";
import { press, render, type, waitFor } from "../support/render";

const mockSignIn = jest.fn(async () => ({ challengeId: "c1", maskedEmail: "a***@test" }));
const mockSendCode = jest.fn(async () => {});

jest.mock("expo-router", () => ({ useRouter: () => ({ canGoBack: () => false, replace: jest.fn(), push: jest.fn() }) }));
jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock("@/features/auth/session", () => ({ useSession: () => ({ parolaGonder: mockSignIn, kodGonder: mockSendCode }) }));
jest.mock("@/components/toast", () => ({ useToast: () => jest.fn() }));
jest.mock("@/lib/api", () => ({ api: Object.assign(jest.fn(), { post: jest.fn() }) }));

const post = (api as unknown as { post: jest.Mock }).post;

jest.setTimeout(30_000);
beforeEach(() => jest.clearAllMocks());

describe("recovery codes", () => {
  it("creates a set with the password and hides it once saved", async () => {
    const created = jest.fn();
    post.mockResolvedValue({ codes: ["ABCD-EFGH", "JKMN-PQRS"], remaining: 2 });
    const screen = await render(createElement(RecoveryCodes, { kalan: 0, onUretildi: created }));

    await press(screen.button("Kurtarma kodu oluştur"));
    await type(screen.labelled("Parolanız"), "sifre12345");
    await press(screen.button("Yeni kodlar oluştur"));

    expect(post).toHaveBeenCalledWith("/me/recovery-codes", { currentPassword: "sifre12345" });
    await waitFor(() => expect(screen.text()).toContain("ABCD-EFGH"));
    expect(created).toHaveBeenCalledWith(2);

    await press(screen.button("Kodları kaydettim"));
    expect(screen.text()).not.toContain("ABCD-EFGH");
  });

  it("shows why the server refused and creates nothing", async () => {
    post.mockRejectedValue(new Error("Parola hatalı"));
    const created = jest.fn();
    const screen = await render(createElement(RecoveryCodes, { kalan: 3, onUretildi: created }));

    await press(screen.button("Kodları yenile"));
    await type(screen.labelled("Parolanız"), "yanlis");
    await press(screen.button("Yeni kodlar oluştur"));

    await waitFor(() => expect(screen.text()).toContain("Parola hatalı"));
    expect(created).not.toHaveBeenCalled();
  });

  it("signs in with a recovery code instead of the e-mailed one", async () => {
    const screen = await render(createElement(Giris));
    await type(screen.labelled("E-posta"), "a@test.example");
    await type(screen.labelled("Parola"), "sifre12345");
    await press(screen.button("Devam et"));

    await press(screen.button("Kurtarma kodu kullanın"));
    await type(screen.labelled("Kurtarma kodu"), "abcd-efgh");
    await press(screen.button("Kurtarma koduyla giriş yap"));

    expect(mockSendCode).toHaveBeenCalledWith("c1", "ABCD-EFGH", true);
  });
});
