import { createContext, useContext, useMemo, useState, ReactNode } from "react";
import { palettes, ThemeColors, ThemeMode } from "../lib/theme";

type ThemeState = {
  /** tema ativo: "light" | "dark" */
  mode: ThemeMode;
  /** atalho para palettes[mode] */
  colors: ThemeColors;
  /** mode === "dark" */
  isDark: boolean;
  /** alterna light <-> dark */
  toggleTheme: () => void;
  /** define o tema explicitamente */
  setMode: (mode: ThemeMode) => void;
};

const ThemeContext = createContext<ThemeState | null>(null);

// Mesmo padrão do AuthContext: hook que grita se usado fora do provider.
export function useAppTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useAppTheme precisa estar dentro do AppThemeProvider");
  return ctx;
}

export function AppThemeProvider({ children }: { children: ReactNode }) {
  // Por enquanto só memória. Pra persistir, salvar `mode` numa storage
  // (ex.: expo-secure-store/AsyncStorage) e inicializar com `setMode`.
  const [mode, setMode] = useState<ThemeMode>("light");

  const value = useMemo<ThemeState>(
    () => ({
      mode,
      colors: palettes[mode],
      isDark: mode === "dark",
      toggleTheme: () => setMode((m) => (m === "dark" ? "light" : "dark")),
      setMode,
    }),
    [mode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
