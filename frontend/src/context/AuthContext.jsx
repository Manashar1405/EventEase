import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import {
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from "../services/apiClient";
import { fetchCurrentUser, loginUser, registerUser } from "../services/authApi";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(getStoredToken()));
  const [sessionNotice, setSessionNotice] = useState("");

  const clearSession = useCallback((notice = "") => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
    setSessionNotice(notice);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession("Your session has expired or is invalid. Please sign in again.");
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    const stored = getStoredToken();
    if (!stored) {
      setIsLoading(false);
      return undefined;
    }

    setIsLoading(true);
    fetchCurrentUser(stored)
      .then((profile) => {
        if (!active) return;
        setUser(profile);
        setToken(stored);
      })
      .catch(() => {
        if (!active) return;
        clearSession("Your session has expired or is invalid. Please sign in again.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async ({ email, password }) => {
    const response = await loginUser({ email, password });
    setStoredToken(response.access_token);
    setToken(response.access_token);
    setUser(response.user);
    setSessionNotice("");
    return response.user;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    return registerUser({ name, email, password });
  }, []);

  const logout = useCallback(() => {
    clearSession("");
  }, [clearSession]);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice("");
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isAdmin: user?.role === "admin",
      isLoading,
      sessionNotice,
      clearSessionNotice,
      login,
      register,
      logout,
    }),
    [user, token, isLoading, sessionNotice, clearSessionNotice, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
