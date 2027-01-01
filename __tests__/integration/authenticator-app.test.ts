import { createElement } from "react";
import { Linking } from "react-native";
import Giris from "@/app/giris";
import { AuthenticatorApp } from "@/features/auth/authenticator-app";
import { api } from "@/lib/api";
import { press, render, type, waitFor } from "../support/render";

const mockSignIn = jest.fn();
const mockSendCode = jest.fn(async () => {});

jest.mock("expo-router", () => ({ useRouter: () => ({ canGoBack: () => false, replace: jest.fn(), push: jest.fn() }) }));
jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock("@/features/auth/session", () => ({ useSession: () => ({ parolaGonder: mockSignIn, kodGonder: mockSendCode }) }));
jest.mock("@/components/toast", () => ({ useToast: () => jest.fn() }));
jest.mock("@/lib/api", () => ({ api: Object.assign(jest.fn(), { post: jest.fn() }) }));

const post = (api as unknown as { post: jest.Mock }).post;

jest.setTimeout(30_000);
beforeEach(() => jest.clearAllMocks());

describe("authenticator app", () => {
  it("is turned on with the password and a code, and shows the recovery codes once", async () => {
    const changed = jest.fn();
    const uri = "otpauth://totp/Donanex:a?secret=ABCDEFGH";
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    const screen = await render(createElement(AuthenticatorApp, { acik: false, onDegisti: changed }));

    await press(screen.button("Uygulama ekle"));
    await type(screen.labelled("Parolanız"), "sifre12345");
    post.mockResolvedValueOnce({ secret: "ABCDEFGH", uri });
    await press(screen.button("Devam et"));
    expect(post).toHaveBeenCalledWith("/me/totp/setup", { currentPassword: "sifre12345" });
    await waitFor(() => expect(screen.text()).toContain("ABCD EFGH"));
    await press(screen.button("Doğrulama uygulamasında aç"));
    expect(openURL).toHaveBeenCalledWith(uri);

    post.mockResolvedValueOnce({ message: "Açıldı", recoveryCodes: ["JKMN-PQRS"] });
    await type(screen.labelled("6 haneli kod"), "123 456");
    await press(screen.button("Onayla ve aç"));
    expect(post).toHaveBeenLastCalledWith("/me/totp/confirm", { code: "123456" });
    await waitFor(() => expect(screen.text()).toContain("JKMN-PQRS"));
    expect(screen.text()).not.toContain("ABCD EFGH");
    expect(changed).toHaveBeenCalled();
    await press(screen.button("Kodları kaydettim"));
    expect(screen.text()).not.toContain("JKMN-PQRS");
  });

  it.each([
    ["123456", { code: "123456" }],
    ["ABCD-EFGH", { recoveryCode: "ABCD-EFGH" }],
  ])("is turned off with the password and %s", async (typed, field) => {
    post.mockRejectedValueOnce(new Error("Kod hatalı"));
    const changed = jest.fn();
    const screen = await render(createElement(AuthenticatorApp, { acik: true, onDegisti: changed }));
    await press(screen.button("Uygulamayı kapat"));
    await type(screen.labelled("Parolanız"), "sifre12345");
    await type(screen.labelled("Uygulamadaki kod"), typed);
    await press(screen.button("Kapat"));
    expect(post).toHaveBeenCalledWith("/me/totp/disable", { currentPassword: "sifre12345", ...field });
    await waitFor(() => expect(screen.text()).toContain("Kod hatalı"));
    expect(changed).not.toHaveBeenCalled();
  });

  it("asks for the app code at sign-in and does not mention an e-mail", async () => {
    mockSignIn.mockResolvedValue({ challengeId: "c1", maskedEmail: "a***@test", method: "totp" });
    const screen = await render(createElement(Giris));
    await type(screen.labelled("E-posta"), "a@test.example");
    await type(screen.labelled("Parola"), "sifre12345");
    await press(screen.button("Devam et"));
    expect(screen.text()).toContain("Doğrulama uygulamanızda");
    expect(screen.text()).not.toContain("a***@test");
    expect(screen.text()).not.toMatch(/Yeni kod|yeniden gönder/);
    await type(screen.labelled("Doğrulama kodu"), "123456");
    expect(mockSendCode).toHaveBeenCalledWith("c1", "123456", false);
  });
});
