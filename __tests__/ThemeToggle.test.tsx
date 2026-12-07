import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { AppThemeProvider, useAppTheme } from "../contexts/ThemeContext";
import { ThemeToggle } from "../components/ThemeToggle";
import { palettes } from "../lib/theme";

// Sonda que expõe o estado do tema como texto, pra inspecionar no teste.
function ThemeProbe() {
  const { mode, isDark, colors } = useAppTheme();
  return <Text testID="probe">{`${mode}|${isDark}|${colors.background}`}</Text>;
}

function renderWithProvider() {
  return render(
    <AppThemeProvider>
      <ThemeToggle />
      <ThemeProbe />
    </AppThemeProvider>
  );
}

const probeText = () => screen.getByTestId("probe").props.children;

describe("ThemeToggle", () => {
  test("começa em light, com paleta light e label pra ativar dark", async () => {
    await renderWithProvider();

    expect(probeText()).toBe(`light|false|${palettes.light.background}`);
    screen.getByLabelText("Ativar tema escuro");
  });

  test("pressionar alterna light -> dark -> light", async () => {
    await renderWithProvider();

    await fireEvent.press(screen.getByLabelText("Ativar tema escuro"));
    expect(probeText()).toBe(`dark|true|${palettes.dark.background}`);
    screen.getByLabelText("Ativar tema claro");

    await fireEvent.press(screen.getByLabelText("Ativar tema claro"));
    expect(probeText()).toBe(`light|false|${palettes.light.background}`);
    screen.getByLabelText("Ativar tema escuro");
  });
});
