export interface ThemeColorPalette {
  background: string;
  onBackground: string;
  surface: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  onSurface: string;
  onSurfaceVariant: string;
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  outline: string;
  outlineVariant: string;
  error: string;
  errorContainer: string;
}

export interface ThemeConfig {
  id: string;
  name: string;
  description: string;
  type: "light" | "dark";
  previewColors: {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
  };
  colors: ThemeColorPalette;
}

export const THEME_LIST: ThemeConfig[] = [
  {
    id: "light",
    name: "라이트 모드",
    description: "장시간 학습과 작업에 편안한 밝은 종이 톤 테마",
    type: "light",
    previewColors: {
      primary: "#2568c7",
      secondary: "#475569",
      background: "#f5f6f8",
      surface: "#ffffff",
    },
    colors: {
      background: "#f5f6f8",
      onBackground: "#171a1f",
      surface: "#ffffff",
      surfaceContainerLowest: "#ffffff",
      surfaceContainerLow: "#eef0f3",
      surfaceContainer: "#e4e7ec",
      surfaceContainerHigh: "#d7dce3",
      surfaceContainerHighest: "#c3c9d3",
      onSurface: "#171a1f",
      onSurfaceVariant: "#5a6270",
      primary: "#2568c7",
      onPrimary: "#ffffff",
      primaryContainer: "#e6effc",
      onPrimaryContainer: "#1a498f",
      secondary: "#475569",
      onSecondary: "#ffffff",
      secondaryContainer: "#e8edf2",
      onSecondaryContainer: "#293545",
      outline: "#8d96a4",
      outlineVariant: "#dfe3e8",
      error: "#c93b3b",
      errorContainer: "#fdeaea",
    },
  },
  {
    id: "dark",
    name: "다크 모드",
    description: "명도 계층과 눈의 피로를 고려한 중성 차콜 다크 테마",
    type: "dark",
    previewColors: {
      primary: "#6ea8e0",
      secondary: "#8b95a5",
      background: "#111317",
      surface: "#171a20",
    },
    colors: {
      background: "#111317",
      onBackground: "#e7eaef",
      surface: "#171a20",
      surfaceContainerLowest: "#171a20",
      surfaceContainerLow: "#1d2128",
      surfaceContainer: "#242933",
      surfaceContainerHigh: "#2d333f",
      surfaceContainerHighest: "#39404f",
      onSurface: "#e7eaef",
      onSurfaceVariant: "#949da9",
      primary: "#6ea8e0",
      onPrimary: "#0d1520",
      primaryContainer: "#1c3147",
      onPrimaryContainer: "#c8e0f7",
      secondary: "#8b95a5",
      onSecondary: "#12151a",
      secondaryContainer: "#252b35",
      onSecondaryContainer: "#d3d9e2",
      outline: "#515a68",
      outlineVariant: "#2a303a",
      error: "#e06c6c",
      errorContainer: "#3d1d1f",
    },
  },
];

export const LIGHT_THEMES = THEME_LIST.filter((t) => t.type === "light");
export const DARK_THEMES = THEME_LIST.filter((t) => t.type === "dark");

export function getThemeById(id: string): ThemeConfig {
  return THEME_LIST.find((t) => t.id === id) || THEME_LIST[0];
}
