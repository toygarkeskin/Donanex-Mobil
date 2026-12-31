/*
 * Web sitesindeki renk belirteçlerinin aynısı (frontend/src/styles): aynı
 * marka mavisi, aynı mürekkep grisi. Uygulama sitenin "kardeşi" görünsün.
 */
export const colors = {
  marka50: "#eef6ff",
  marka100: "#d9eafd",
  marka200: "#b3d6fa",
  marka500: "#2997ff",
  marka600: "#0071e3",
  marka700: "#0066cc",
  gece: "#111113",
  urun: "#fbfbfd",
  murekkep50: "#f5f5f7",
  murekkep100: "#ececef",
  murekkep200: "#d2d2d7",
  murekkep300: "#b4b4b9",
  murekkep400: "#86868b",
  murekkep500: "#6e6e73",
  murekkep600: "#515154",
  murekkep700: "#424245",
  murekkep800: "#1d1d1f",
  murekkep900: "#1d1d1f",
  beyaz: "#ffffff",
  yesil: "#047857",
  yesilAcik: "#ecfdf5",
  kirmizi: "#b91c1c",
  kirmiziAcik: "#fef2f2",
  amber: "#f59e0b",
  amberAcik: "#fffbeb"
} as const;

/** Yalnızca yılbaşı süsleri (src/features/new-year); normal görünümde kullanılmaz. */
export const newYearColors = {
  kirmizi: "#b3182a",
  altin: "#ffce5c",
  kablo: "#325c3b",
  kar: "#cbddf2",
  karGolgesi: "#b9cde6",
  isiklar: ["#e33244", "#f5b52e", "#2f9e5b", "#3f8fe0"]
} as const;

export const spacing = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
export const radius = { s: 10, m: 14, l: 20, xl: 28, tam: 999 } as const;

export const shadow = {
  shadowColor: "#000000",
  shadowOpacity: 0.05,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2
} as const;

/**
 * İçeriğin üstünde yüzen cam çubuklar. `boxShadow` yalnızca kutunun dışına
 * çizilir; eski gölge ayarları saydam zeminin içinden görünürdü.
 */
export const floatingShadow = { boxShadow: "0px 6px 24px rgba(0, 0, 0, 0.16)" } as const;
