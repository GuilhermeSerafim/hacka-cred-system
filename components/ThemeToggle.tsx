import { StyleSheet, TouchableOpacity } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAppTheme } from "../contexts/ThemeContext";

// Botão pequeno pra alternar light/dark. Por enquanto usado só na login.
export function ThemeToggle() {
  const { isDark, toggleTheme, colors } = useAppTheme();

  return (
    <TouchableOpacity
      onPress={toggleTheme}
      activeOpacity={0.85}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
      style={[styles.button, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <Ionicons name={isDark ? "sunny-outline" : "moon-outline"} size={18} color={colors.text} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 38,
    height: 38,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
