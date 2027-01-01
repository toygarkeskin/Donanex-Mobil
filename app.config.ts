import type { ConfigContext, ExpoConfig } from "expo/config";

/*
 * Ayarların kendisi app.json'da. Burada yalnızca EAS derlemesi denetlenir: sunucu adresi verilmeden
 * derlenen uygulama telefonun kendisine (localhost) bağlanmaya çalışır ve hiçbir ekranı açılmaz.
 * EAS_BUILD yalnızca EAS'in derleme makinesinde vardır; yerel çalışma ve testler etkilenmez.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  if (process.env.EAS_BUILD === "true") {
    // Demo salt okunurdur ve parola sormaz: telefona kurulan uygulama yanlışlıkla demo olmasın.
    if (process.env.EXPO_PUBLIC_DEMO === "1") {
      throw new Error("EXPO_PUBLIC_DEMO is only for the browser demo; remove it from the EAS environment.");
    }
    const adres = process.env.EXPO_PUBLIC_API_URL?.trim() ?? "";
    if (!/^https:\/\/[^/?#@\s\\]+\/*$/i.test(adres) || /^https:\/\/(localhost|127\.)/i.test(adres)) {
      throw new Error(
        "EXPO_PUBLIC_API_URL must be the https address of the Donanex server, without a path. See docs/release/eas-configuration.md."
      );
    }
  }
  // Tarayıcı demosu tanıtım sayfasının içinde, /uygulama altında yayınlanır.
  if (process.env.EXPO_PUBLIC_DEMO === "1") {
    return { ...config, experiments: { ...config.experiments, baseUrl: "/uygulama" } } as ExpoConfig;
  }
  return config as ExpoConfig;
};
