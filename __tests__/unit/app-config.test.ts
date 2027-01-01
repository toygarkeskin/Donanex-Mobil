import type { ConfigContext } from "expo/config";
import appConfig from "../../app.config";

const context = { config: { name: "Donanex", slug: "donanex-mobil" } } as ConfigContext;
const EAS_BUILD = process.env.EAS_BUILD;
const EXPO_PUBLIC_API_URL = process.env.EXPO_PUBLIC_API_URL;
const EXPO_PUBLIC_DEMO = process.env.EXPO_PUBLIC_DEMO;

const restore = (name: string, value: string | undefined) => {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
};
afterEach(() => {
  restore("EAS_BUILD", EAS_BUILD);
  restore("EXPO_PUBLIC_API_URL", EXPO_PUBLIC_API_URL);
  restore("EXPO_PUBLIC_DEMO", EXPO_PUBLIC_DEMO);
});

const build = (address?: string) => {
  process.env.EAS_BUILD = "true";
  if (address === undefined) delete process.env.EXPO_PUBLIC_API_URL;
  else process.env.EXPO_PUBLIC_API_URL = address;
  return () => appConfig(context);
};

describe("app config on EAS", () => {
  it.each([undefined, "", "http://shop.example.com", "https://localhost:8090", "https://shop.example.com/api"])(
    "stops the build when the server address is %s",
    (address) => {
      expect(build(address)).toThrow("EXPO_PUBLIC_API_URL");
    },
  );

  it("keeps the settings when the address is valid", () => {
    expect(build("https://shop.example.com")()).toEqual(context.config);
  });

  it("stops the build when the demo is switched on", () => {
    process.env.EXPO_PUBLIC_DEMO = "1";
    expect(build("https://shop.example.com")).toThrow("EXPO_PUBLIC_DEMO");
  });

  it("does not ask for an address outside EAS", () => {
    delete process.env.EAS_BUILD;
    delete process.env.EXPO_PUBLIC_API_URL;
    expect(appConfig(context)).toEqual(context.config);
  });
});
