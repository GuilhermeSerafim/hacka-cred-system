// Design tokens dos temas (light/dark). Camada pura, sem React.
// Adicionar um tema novo = adicionar uma entrada em `palettes`.
//
// Regra: em `light`, os valores são EXATAMENTE os usados hoje (fidelidade ao
// Figma). Em `dark`, a paleta é derivada (fundos escuros, texto claro, mesmo
// roxo da marca, ajustado só pra contraste). Telas consomem `ThemeColors`
// por nome semântico, nunca hex direto.

export type ThemeMode = "light" | "dark";

export interface ThemeColors {
  /** fundo da tela */
  background: string;
  /** superfícies sobre o fundo: inputs, cards */
  surface: string;
  /** texto principal */
  text: string;
  /** textos secundários */
  textSecondary: string;
  /** bordas (ex.: de inputs) */
  border: string;
  /** cor da marca */
  primary: string;
  /** texto/ícone sobre `primary` */
  onPrimary: string;
  /** fundo sutil roxo (botões secundários) */
  primarySurface: string;
  /** texto/ícone sobre `primarySurface` */
  primarySurfaceText: string;
  /** fundo sutil informativo (ex.: caixa de segurança) */
  infoSurface: string;
  /** texto sobre `infoSurface` */
  infoSurfaceText: string;
  /** ícone sobre `infoSurface` */
  infoIcon: string;
}

const light: ThemeColors = {
  background: "#FFFFFF",
  surface: "#FFFFFF",
  text: "#111111",
  textSecondary: "#333333",
  border: "#E5E5EA",
  primary: "#6200FF",
  onPrimary: "#FFFFFF",
  primarySurface: "#EAE6FF",
  primarySurfaceText: "#2A1A6B",
  infoSurface: "#D6E0FF",
  infoSurfaceText: "#1E2B5A",
  infoIcon: "#2F5BD8",
};

const dark: ThemeColors = {
  background: "#0F0F12",
  surface: "#1C1C1E",
  text: "#F5F5F7",
  textSecondary: "#A1A1A6",
  border: "#3A3A3C",
  // roxo da marca, um pouco mais claro só pra contrastar no fundo escuro
  primary: "#8C5CFF",
  onPrimary: "#FFFFFF",
  primarySurface: "#241A3D",
  primarySurfaceText: "#D4C6FF",
  infoSurface: "#16233F",
  infoSurfaceText: "#B8CCFF",
  infoIcon: "#8FB2FF",
};

export const palettes: Record<ThemeMode, ThemeColors> = { light, dark };
