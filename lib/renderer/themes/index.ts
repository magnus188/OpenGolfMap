import type { Theme } from "./types";
import { garminTheme } from "./garmin";
import { minimalTheme } from "./minimal";
import { darkTheme } from "./dark";
import { lividTheme } from "./livid";

export type { Theme, FeatureStyle, LabelStyle } from "./types";

export const themes: Record<string, Theme> = {
  garmin: garminTheme,
  minimal: minimalTheme,
  dark: darkTheme,
  livid: lividTheme,
};

export const themeList: Theme[] = [garminTheme, minimalTheme, darkTheme, lividTheme];

export const DEFAULT_THEME_ID = "garmin";

export function getTheme(id: string | undefined): Theme {
  return (id && themes[id]) || garminTheme;
}
