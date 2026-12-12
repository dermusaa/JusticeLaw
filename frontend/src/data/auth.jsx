// DEMO authentication only. This is not real security: accounts and the shared demo
// password are visible in the client bundle. Real auth lives in /backend (Argon2id + server sessions).
import { createContext, useContext, useEffect, useState } from "react";
import { useStore } from "./store.jsx";
import { DEMO_PASSWORD } from "./seed.js";
import { api, apiEnabled } from "../api/client.js";

const Ctx = createContext(null);
const KEY = "jl-demo-session";
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };

export const homeFor = (role) => (role === "ADMIN" ? "/admin" : role === "LAWYER" ? "/lawyer" : "/client");

export function AuthProvider({ children }) {
  const store = useStore();
  const [user, setUser] = useState(() => apiEnabled ? null : read());
  const [loading, setLoading] = useState(apiEnabled);
  useEffect(() => {
    if (!apiEnabled) return;
    let current = true;
    api.me().then((account) => { if (current) setUser(account); }).catch(() => {})
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, []);
  const set = (u) => { setUser(u); if (!apiEnabled) { try { u ? sessionStorage.setItem(KEY, JSON.stringify(u)) : sessionStorage.removeItem(KEY); } catch { /* ignore */ } } };
  const login = async (email, password, code) => {
    if (apiEnabled) { try { const u = await api.login(email, password, code); set(u); return { ok: true, user: u }; } catch (e) { return { ok: false, error: e.message }; } }
    const u = store.data.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || password !== DEMO_PASSWORD) return { ok: false, error: "Invalid email or password." };
    set(u); return { ok: true, user: u };
  };
  const register = ({ name, email }) => {
    if (store.data.users.some((x) => x.email.toLowerCase() === email.trim().toLowerCase())) return { ok: false, error: "An account with this email already exists." };
    const client = store.add("clients", { name, email, phone: "", company: "" });
    const u = store.add("users", { email: email.trim(), name, role: "CLIENT", clientId: client.id });
    set(u); return { ok: true, user: u };
  };
  return <Ctx.Provider value={{ user, loading, login, register, setUser, logout: async () => {
    if (apiEnabled) await api.logout();
    set(null);
  } }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);
