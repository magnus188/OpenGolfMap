import type { Theme } from "./types";
import { normalTheme } from "./normal";
import { minimalTheme } from "./minimal";
import { darkTheme } from "./dark";
import { lividTheme } from "./livid";

export type { Theme, FeatureStyle, LabelStyle } from "./types";

export const themes: Record<string, Theme> = {
  normal: normalTheme,
  minimal: minimalTheme,
  dark: darkTheme,
  livid: lividTheme,
};

export const themeList: Theme[] = [normalTheme, minimalTheme, darkTheme, lividTheme];

export const DEFAULT_THEME_ID = "normal";

export function getTheme(id: string | undefined): Theme {
  return (id && themes[id]) || normalTheme;
}
