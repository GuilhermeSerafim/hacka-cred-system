import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";
import * as SecureStore from "expo-secure-store";

type AuthState = {
  isLoading: boolean;                       // true enquanto lê o token do celular
  isLoggedIn: boolean;                      // true se existe token
  token: string | null;                     // para usar nas chamadas da API
  signIn: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth precisa estar dentro do AuthProvider");
  return ctx;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);

  // roda uma vez quando o app abre: lê o token salvo
  useEffect(() => {
    SecureStore.getItemAsync("token")
      .then(setToken)
      .catch(() => setToken(null))
      .finally(() => setIsLoading(false));
  }, []);

  async function signIn(newToken: string) {
    await SecureStore.setItemAsync("token", newToken);
    setToken(newToken);
  }

  const signOut = useCallback(async () => {
    try { await SecureStore.deleteItemAsync("token"); }
    finally { setToken(null); }
  }, []);

  return (
    <AuthContext.Provider
      value={{ isLoading, isLoggedIn: !!token, token, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}
