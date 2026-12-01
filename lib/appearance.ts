export type Language = "en" | "th";
export type Theme = "light" | "dark";
export type Appearance = { theme: Theme; accent: string; language: Language };

export const defaultAppearance: Appearance = { theme: "dark", accent: "#cfb8ff", language: "en" };

export function normalizeAppearance(value: unknown): Appearance {
  if (typeof value !== "object" || value === null) return defaultAppearance;
  const { theme, accent, language } = value as Partial<Appearance>;
  return {
    theme: theme === "light" ? "light" : "dark",
    accent: typeof accent === "string" && /^#[\da-f]{6}$/i.test(accent) ? accent.toLowerCase() : defaultAppearance.accent,
    language: language === "th" ? "th" : "en",
  };
}
