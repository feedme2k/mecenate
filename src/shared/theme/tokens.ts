/**
 * Дизайн-токены: цвета, отступы, радиусы, типографика.
 * appTheme подключается к NavigationContainer, остальное импортируют экраны напрямую.
 */
import { DefaultTheme, Theme } from "@react-navigation/native";

export const colors = {
  /** App canvas (feed) */
  background: "#F5F5F5",
  surface: "#FFFFFF",
  surfaceMuted: "#EEEEEE",
  textPrimary: "#111827",
  textSecondary: "#6B7280",
  textMuted: "#757575",
  accent: "#6200EE",
  onAccent: "#FFFFFF",
  danger: "#DC2626",
  border: "#E0E0E0",
  chipSurface: "#EEEEEE",
  overlayScrim: "rgba(0,0,0,0.35)",
  likeSurface: "#E8E8E8",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

export const radius = {
  sm: 8,
  md: 10,
  lg: 12,
  xl: 20,
  pill: 999,
};

export const sizes = {
  avatar: 32,
  avatarLg: 40,
  feedCover: 200,
  detailCover: 280,
  composerHeight: 90,
};

export const typography = {
  label: { fontSize: 12, lineHeight: 16, fontWeight: "500" as const },
  body: { fontSize: 14, lineHeight: 20, fontWeight: "400" as const },
  bodyStrong: { fontSize: 14, lineHeight: 20, fontWeight: "600" as const },
  title: { fontSize: 16, lineHeight: 22, fontWeight: "700" as const },
  heroTitle: { fontSize: 20, lineHeight: 28, fontWeight: "700" as const },
};

export const appTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.background,
    card: colors.surface,
    text: colors.textPrimary,
    border: colors.border,
    primary: colors.accent,
    notification: colors.accent,
  },
};
