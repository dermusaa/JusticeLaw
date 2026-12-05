// Holds the signed-in user. Session lives in an HttpOnly cookie; nothing sensitive in localStorage.
import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, setCsrfToken } from "../services/api.js";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const apply = useCallback((res) => { setCsrfToken(res?.csrfToken ?? null); setUser(res?.user ?? null); }, []);
  useEffect(() => { api.me().then(apply).catch(() => apply(null)).finally(() => setLoading(false)); }, [apply]);

  const login = async (data) => { const res = await api.login(data); apply(res); return res.user; };
  const logout = async () => { await api.logout().catch(() => {}); apply(null); };
  return <AuthContext.Provider value={{ user, loading, login, logout, setUser, clear: () => apply(null) }}>{children}</AuthContext.Provider>;
}

export const homeFor = (role) => ({ CLIENT: "/portal/client", LAWYER: "/portal/lawyer", ADMIN: "/portal/admin" })[role] ?? "/login";
