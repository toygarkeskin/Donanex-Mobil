import { act, createElement } from "react";
import Addresses from "@/app/adresler";
import Support from "@/app/destek";
import StoreApplication from "@/app/magaza-basvurusu";
import Register from "@/app/kayit";
import { NotificationPreferences } from "@/features/account/notification-preferences";
import { api } from "@/lib/api";
import { press, render, type, waitFor } from "../support/render";

const mockBack = jest.fn();
const mockRegister = jest.fn();
const mockRefresh = jest.fn(async () => {});
let mockUser: { id: string; email: string; fullName: string } | null = null;

jest.mock("expo-router", () => {
  const router = { back: () => mockBack(), replace: jest.fn(), push: jest.fn(), canGoBack: () => true };
  return { Redirect: () => null, useRouter: () => router };
});
jest.mock("expo-document-picker", () => ({ getDocumentAsync: jest.fn() }));
jest.mock("@/features/auth/session", () => ({
  useSession: () => ({ hazir: true, kullanici: mockUser, kayitOl: mockRegister, yenile: mockRefresh }),
}));
jest.mock("@/components/toast", () => {
  const toast = jest.fn();
  return { useToast: () => toast };
});
jest.mock("@/lib/api", () => ({ api: Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() }) }));

const { get, post, put } = api as unknown as Record<"get" | "post" | "put", jest.Mock>;

jest.setTimeout(30_000);
beforeEach(() => {
  jest.clearAllMocks();
  mockUser = { id: "u1", email: "a@test.example", fullName: "Ada Test" };
});

describe("addresses", () => {
  it("saves a new address with an empty postal code as null", async () => {
    get.mockResolvedValue({ items: [] });
    post.mockResolvedValue({});
    const screen = await render(createElement(Addresses));
    await waitFor(() => expect(screen.button("Yeni adres")).toBeDefined());
    await press(screen.button("Yeni adres"));
    await type(screen.labelled("Ad Soyad *"), "Ada Test");
    await type(screen.labelled("Telefon *"), "5550000000");
    await type(screen.labelled("İl *"), "İzmir");
    await type(screen.labelled("İlçe *"), "Konak");
    await type(screen.labelled("Açık adres *"), "Deneme Sokak 1");
    await press(screen.button("Kaydet"));
    expect(post).toHaveBeenCalledWith("/me/addresses", {
      title: "",
      fullName: "Ada Test",
      phone: "5550000000",
      city: "İzmir",
      district: "Konak",
      line: "Deneme Sokak 1",
      postalCode: null,
    });
  });
});

describe("support request", () => {
  it("lets a guest open a ticket and shows its number", async () => {
    mockUser = null;
    post.mockResolvedValue({ id: "t1", reference: "DT-42" });
    const screen = await render(createElement(Support));
    await type(screen.labelled("E-posta *"), "g@test.example");
    await type(screen.labelled("Ad Soyad *"), "Guest");
    await type(screen.labelled("Konu *"), "Kargo");
    await type(screen.labelled("Mesajınız *"), "Nerede kaldı?");
    await press(screen.button("Talebi gönder"));
    expect(post).toHaveBeenCalledWith("/support/tickets", {
      email: "g@test.example",
      fullName: "Guest",
      subject: "Kargo",
      message: "Nerede kaldı?",
    });
    expect(screen.text()).toContain("DT-42");
  });

  it("does not send an empty form", async () => {
    const screen = await render(createElement(Support));
    await press(screen.button("Talebi gönder"));
    expect(post).not.toHaveBeenCalled();
  });
});

describe("store application", () => {
  it("sends the form and shows the server's answer", async () => {
    post.mockResolvedValue({ message: "Başvurunuz alındı." });
    const screen = await render(createElement(StoreApplication));
    await type(screen.labelled("Mağaza adı *"), "Parça Evi");
    await type(screen.labelled("Mağaza açıklaması *"), "Donanım");
    await type(screen.labelled("İletişim e-postası *"), "s@test.example");
    await type(screen.labelled("Telefon *"), "5550000000");
    await press(screen.button("Başvuruyu gönder"));
    expect(post).toHaveBeenCalledWith("/me/store-application", {
      name: "Parça Evi",
      description: "Donanım",
      contactEmail: "s@test.example",
      phone: "5550000000",
      taxNumber: "",
    });
    expect(screen.text()).toContain("Başvurunuz alındı.");
    expect(mockRefresh).toHaveBeenCalled();
  });
});

describe("notification preferences", () => {
  it("cannot be changed while they are being saved, so no change is lost", async () => {
    get.mockResolvedValue({ topics: [{ topic: "shipping", email: true, inApp: true }] });
    let answer: (value: unknown) => void = () => {};
    put.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const screen = await render(createElement(NotificationPreferences));
    const email = () => screen.labelled("Kargo adımları: e-posta");
    await waitFor(() => expect(email()).toBeDefined());
    await act(async () => email()!.props.onChange({ nativeEvent: { value: false } }));
    await press(screen.button("Tercihlerimi kaydet"));
    expect(put).toHaveBeenCalledWith("/me/notification-preferences", { topics: [{ topic: "shipping", email: false, inApp: true }] });
    expect(email()!.props.disabled).toBe(true);
    await act(async () => answer({}));
    expect(email()!.props.disabled).toBeFalsy();
  });
});

describe("registration", () => {
  it("trims the name and e-mail and leaves the screen", async () => {
    mockRegister.mockResolvedValue(undefined);
    const screen = await render(createElement(Register));
    await type(screen.labelled("Ad soyad"), "  Ada Test ");
    await type(screen.labelled("E-posta"), " a@test.example ");
    await type(screen.labelled("Parola"), "parola12345");
    await press(screen.button("Kayıt ol"));
    expect(mockRegister).toHaveBeenCalledWith("Ada Test", "a@test.example", "parola12345");
    expect(mockBack).toHaveBeenCalled();
  });

  it("shows why registration failed and stays", async () => {
    mockRegister.mockRejectedValue(new Error("Bu e-posta kayıtlı."));
    const screen = await render(createElement(Register));
    await type(screen.labelled("Ad soyad"), "Ada");
    await type(screen.labelled("E-posta"), "a@test.example");
    await type(screen.labelled("Parola"), "parola12345");
    await press(screen.button("Kayıt ol"));
    expect(screen.text()).toContain("Bu e-posta kayıtlı.");
    expect(mockBack).not.toHaveBeenCalled();
  });
});
