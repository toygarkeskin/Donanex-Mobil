import { isAllowedInDemo } from "@/lib/demo";

describe("tarayıcı demosu", () => {
  test("okuma istekleri geçer", () => {
    expect(isAllowedInDemo("GET", "/products?q=klavye")).toBe(true);
    expect(isAllowedInDemo("GET", "/me/orders")).toBe(true);
  });

  test("oturumu açıp kapatan uçlar geçer", () => {
    for (const yol of ["/auth/demo", "/auth/sign-out", "/oauth/token", "/oauth/revoke"]) {
      expect(isAllowedInDemo("POST", yol)).toBe(true);
    }
  });

  test.each([
    ["POST", "/cart/items"],
    ["PUT", "/cart/items/1"],
    ["DELETE", "/me/addresses/1"],
    ["PATCH", "/me"],
    ["POST", "/orders"],
    ["POST", "/auth/sign-in"],
    ["POST", "/auth/register"],
    ["GET", "/me/data-export"]
  ])("%s %s gönderilmez", (method, yol) => {
    expect(isAllowedInDemo(method, yol)).toBe(false);
  });
});
