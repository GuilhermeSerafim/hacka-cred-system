import { palettes, ThemeColors, ThemeMode } from "../lib/theme";

// Todos os tokens semânticos que uma tela pode consumir.
const COLOR_KEYS: (keyof ThemeColors)[] = [
  "background",
  "surface",
  "text",
  "textSecondary",
  "border",
  "primary",
  "onPrimary",
  "primarySurface",
  "primarySurfaceText",
  "infoSurface",
  "infoSurfaceText",
  "infoIcon",
];

describe("lib/theme", () => {
  test("tem paleta para os dois modos", () => {
    expect(Object.keys(palettes).sort()).toEqual(["dark", "light"]);
  });

  test.each(["light", "dark"] as ThemeMode[])(
    "paleta %s define todos os tokens, sem vazio",
    (mode) => {
      const colors = palettes[mode];
      expect(Object.keys(colors).sort()).toEqual([...COLOR_KEYS].sort());
      for (const key of COLOR_KEYS) {
        expect(typeof colors[key]).toBe("string");
        expect(colors[key].length).toBeGreaterThan(0);
      }
    }
  );

  test("light preserva os valores atuais (fidelidade ao Figma)", () => {
    expect(palettes.light).toMatchObject({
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
    });
  });

  test("dark não é igual a light e inverte fundo/texto", () => {
    expect(palettes.dark).not.toEqual(palettes.light);
    expect(palettes.dark.background).not.toBe(palettes.light.background);
    expect(palettes.dark.text).not.toBe(palettes.light.text);
  });
});
