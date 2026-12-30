import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { STORAGE_KEYS } from "@/constants/config";
import { api } from "@/services/api";
import { disconnectSocket } from "@/services/socket";
import type { User } from "@/types/chat";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isHydrating: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  enterAsGuest: (username: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);

  const persistSession = useCallback((nextUser: User, nextToken: string) => {
    setUser(nextUser);
    setToken(nextToken);
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, nextToken);
    localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(nextUser));
  }, []);

  const logout = useCallback(() => {
    disconnectSocket();
    setUser(null);
    setToken(null);
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
  }, []);

  useEffect(() => {
    const savedToken = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!savedToken) {
      setIsHydrating(false);
      return;
    }

    let cancelled = false;
    api
      .getMe(savedToken)
      .then(({ user: hydratedUser }) => {
        if (!cancelled) {
          persistSession(hydratedUser, savedToken);
        }
      })
      .catch(() => {
        if (!cancelled) {
          logout();
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsHydrating(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [logout, persistSession]);

  const login = useCallback(
    async (username: string, password: string) => {
      const data = await api.login(username, password);
      persistSession(data.user, data.token);
    },
    [persistSession]
  );

  const register = useCallback(
    async (username: string, password: string) => {
      const data = await api.register(username, password);
      persistSession(data.user, data.token);
    },
    [persistSession]
  );

  const enterAsGuest = useCallback(
    async (username: string) => {
      const data = await api.guestLogin(username);
      persistSession(data.user, data.token);
    },
    [persistSession]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isHydrating,
      login,
      register,
      enterAsGuest,
      logout,
    }),
    [user, token, isHydrating, login, register, enterAsGuest, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
