import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { STORAGE_KEYS } from "@/constants/config";
import { api } from "@/services/api";
import { disconnectSocket } from "@/services/socket";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isHydrating, setIsHydrating] = useState(() =>
    Boolean(localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN))
  );

  const persistSession = useCallback((nextUser, nextToken) => {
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
    if (!savedToken) return;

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
    async (username, password) => {
      const data = await api.login(username, password);
      persistSession(data.user, data.token);
    },
    [persistSession]
  );

  const register = useCallback(
    async (username, password) => {
      const data = await api.register(username, password);
      persistSession(data.user, data.token);
    },
    [persistSession]
  );

  const enterAsGuest = useCallback(
    async (username) => {
      const data = await api.guestLogin(username);
      persistSession(data.user, data.token);
    },
    [persistSession]
  );

  const value = useMemo(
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

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
