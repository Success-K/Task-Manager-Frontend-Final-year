import { createContext, useContext, ReactNode } from "react";
import { useAppStore } from "@/store/useAppStore";

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<boolean>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading, login, logout } = useAppStore();

  const signIn = async (email: string, password: string) => {
    return login(email, password);
  };

  /* --- commented out mock auth ---
  // const signIn = (email: string, password: string) => {
  //   return login(email, password);
  // };
  */

  const signOut = () => {
    logout();
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
