import { Stack } from "expo-router";
import Constants from "expo-constants";
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { AuthProvider } from "../contexts/AuthContext";
import { AppThemeProvider } from "../contexts/ThemeContext";
import { prepareFontCache } from "../lib/expo-go-font-cache.cjs";

const needsFontCache = __DEV__ && Platform.OS === "android" && Constants.executionEnvironment === "storeClient";

export default function RootLayout() {
  const [ready, setReady] = useState(!needsFontCache);
  useEffect(() => {
    if (!needsFontCache) return;
    let mounted = true;
    void import("expo-file-system/legacy")
      .then(storage => prepareFontCache(storage))
      .catch(() => {})
      .finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, []);
  if (!ready) return null;
  return (
    <AppThemeProvider>
      <AuthProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </AuthProvider>
    </AppThemeProvider>
  );
}
