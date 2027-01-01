import { createElement } from "react";
import { Linking } from "react-native";
import Giris from "@/app/giris";
import { AuthenticatorApp } from "@/features/auth/authenticator-app";
import { api } from "@/lib/api";
import { press, render, type, waitFor } from "../support/render";

const mockSignIn = jest.fn();
const mockSendCode = jest.fn(async () => {});
const mockResend = jest.fn(async () => 30);

jest.mock("expo-router", () => ({ useRouter: () => ({ canGoBack: () => false, replace: jest.fn(), push: jest.fn() }) }));
jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock("@/features/auth/session", () => ({ useSession: () => ({ parolaGonder: mockSignIn, kodGonder: mockSendCode, koduYenidenGonder: mockResend }) }));
jest.mock("@/components/toast", () => ({ useToast: () => jest.fn() }));
jest.mock("@/lib/api", () => ({ api: Object.assign(jest.fn(), { post: jest.fn() }) }));

const post = (api as unknown as { post: jest.Mock }).post;

jest.setTimeout(30_000);
beforeEach(() => jest.clearAllMocks());

describe("authenticator app", () => {
  it("is turned on with the password and a code", async () => {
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

    post.mockResolvedValueOnce({ message: "Açıldı", enabled: true });
    await type(screen.labelled("6 haneli kod"), "123 456");
    await press(screen.button("Onayla ve aç"));
    expect(post).toHaveBeenLastCalledWith("/me/totp/enable", { code: "123456" });
    await waitFor(() => expect(changed).toHaveBeenCalled());
    expect(screen.text()).not.toContain("ABCD EFGH");
  });

  it("is turned off with the password, and stays on when the server refuses it", async () => {
    post.mockRejectedValueOnce(new Error("Mevcut parola hatalı"));
    const changed = jest.fn();
    const screen = await render(createElement(AuthenticatorApp, { acik: true, onDegisti: changed }));
    await press(screen.button("Uygulamayı kapat"));
    await type(screen.labelled("Parolanız"), "sifre12345");
    await press(screen.button("Kapat"));
    expect(post).toHaveBeenCalledWith("/me/totp/disable", { currentPassword: "sifre12345" });
    await waitFor(() => expect(screen.text()).toContain("Mevcut parola hatalı"));
    expect(changed).not.toHaveBeenCalled();

    post.mockResolvedValueOnce({ message: "Kapatıldı", enabled: false });
    await press(screen.button("Kapat"));
    await waitFor(() => expect(changed).toHaveBeenCalled());
  });

  it("asks for the app code at sign-in and does not mention an e-mail", async () => {
    mockSignIn.mockResolvedValue({ challengeId: "c1", maskedEmail: "a***@test", method: "totp" });
    const screen = await render(createElement(Giris));
    await type(screen.labelled("E-posta"), "a@test.example");
    await type(screen.labelled("Parola"), "sifre12345");
    await press(screen.button("Devam et"));
    expect(screen.text()).toContain("Doğrulama uygulamanızda");
    expect(screen.text()).not.toContain("a***@test");
    await type(screen.labelled("Doğrulama kodu"), "123456");
    expect(mockSendCode).toHaveBeenCalledWith("c1", "123456", false);
  });

  it("can send the sign-in code by e-mail instead of the app", async () => {
    mockSignIn.mockResolvedValue({ challengeId: "c1", maskedEmail: "a***@test", method: "totp" });
    const screen = await render(createElement(Giris));
    await type(screen.labelled("E-posta"), "a@test.example");
    await type(screen.labelled("Parola"), "sifre12345");
    await press(screen.button("Devam et"));
    await press(screen.button("Kodu e-postayla gönder"));
    expect(mockResend).toHaveBeenCalledWith("c1");
    await waitFor(() => expect(screen.text()).toContain("a***@test"));
    expect(screen.text()).not.toContain("Doğrulama uygulamanızda");
    expect(screen.text()).toContain("Yeni kod (30 sn)");
  });
});
