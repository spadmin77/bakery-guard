import React, { createContext, useContext, useState, useEffect } from "react";
import { api, setSession } from "../lib/api";
export type Role = "Owner" | "Baker" | "Salesperson";
export interface User {
  id: string;
  name: string;
  role: Role;
  avatar_url?: string | null;
}
interface Auth {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<void>;
  isLoading: boolean;
}
const Context = createContext<Auth | null>(null);
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => {
    function end() {
      setUser(null);
    }
    window.addEventListener("session-ended", end);
    return () => window.removeEventListener("session-ended", end);
  }, []);
  async function login(email: string, password: string) {
    const result = await api("login", { email, password });
    setSession(result.token);
    setUser(result.user);
  }
  async function logout() {
    const request = api("logout");
    setSession("");
    window.dispatchEvent(new Event("session-ended"));
    setUser(null);
    await request.catch(() => {});
  }
  async function updateProfile({ avatar_url }: Partial<User>) {
    if (!user) return;
    await api("update", { avatar_url }, { table: "profiles", id: user.id });
    setUser((current) =>
      current?.id === user.id ? { ...current, avatar_url } : current,
    );
  }
  return (
    <Context.Provider
      value={{ user, login, logout, updateProfile, isLoading: false }}
    >
      <React.Fragment key={user?.id || "guest"}>{children}</React.Fragment>
    </Context.Provider>
  );
}
export function useAuth() {
  const auth = useContext(Context);
  if (!auth) throw Error("Missing AuthProvider");
  return auth;
}
