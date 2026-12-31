import { get } from "idb-keyval";
import { remember, forget, profileKey, entries } from "../lib/offline";
import { loginAddress } from "../lib/loginAddress";
import { FirstPassword } from "../pages/FirstPassword";
import React, { createContext, useContext, useState, useEffect } from "react";
import { api, supabase } from "../lib/api";
import { storage } from "../lib/storage";
export function identity(user: User) {
  return (
    user.id +
    ":" +
    user.role +
    ":" +
    !!user.must_change_password +
    ":" +
    (user.permissions ?? user.page_access ?? []).join(",")
  );
}
export type Role = import("../types").UserRole;
export interface User {
  id: string;
  name: string;
  role: Role;
  page_access?: string[];
  permissions?: string[];
  permission_overrides?: Record<string, boolean>;
  can_review_batches?: boolean;
  must_change_password?: boolean;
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
  const [isLoading, setLoading] = useState(true);
  useEffect(() => {
    let current = 0;
    async function load(id?: string) {
      const version = ++current;
      if (!id) {
        setUser(null);
        setLoading(false);
        window.dispatchEvent(new Event("session-ended"));
        return;
      }
      if (!navigator.onLine) {
        const saved = await get<User>(profileKey(id)).catch(() => undefined);
        if (version !== current) return;
        const cached = saved?.id === id ? saved : null;
        storage.switchScope(cached ? identity(cached) : undefined);
        setUser(cached);
        setLoading(false);
        return;
      }
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", id)
        .eq("active", true)
        .maybeSingle();
      if (version !== current) return;
      if (data && !error) remember(data);
      if (!error && !data) void forget(id);
      storage.switchScope(!error && data ? identity(data) : undefined);
      setUser(error ? null : data);
      setLoading(false);
      if (!error && !data) void supabase.auth.signOut({ scope: "local" });
    }
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void load(session?.user.id);
    });
    const recheck = () => {
      void supabase.auth.getSession().then(({ data }) => {
        if (data.session) void load(data.session.user.id);
      });
    };
    window.addEventListener("online", recheck);
    window.addEventListener("check-member", recheck);
    return () => {
      current++;
      subscription.unsubscribe();
      window.removeEventListener("online", recheck);
      window.removeEventListener("check-member", recheck);
    };
  }, []);
  async function login(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginAddress(email),
      password,
    });
    if (error) throw error;
    const profile = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .eq("active", true)
      .maybeSingle();
    if (!profile.data) {
      await supabase.auth.signOut({ scope: "local" });
      throw Error("Account inactive");
    }
    remember(profile.data);
    storage.switchScope(identity(profile.data));
    setUser(profile.data);
  }
  async function logout() {
    if (
      user &&
      (await entries(identity(user)).catch(() => [])).length &&
      !window.confirm(
        "Unsynced entries will stay on this device. Sign in again with this account to sync. Sign out?",
      )
    )
      return;
    if (user) await forget(user.id).catch(() => {});
    setUser(null);
    window.dispatchEvent(new Event("session-ended"));
    await supabase.auth.signOut({ scope: "local" });
  }
  async function updateProfile({ avatar_url }: Partial<User>) {
    if (!user) return;
    await api("update", { avatar_url }, { table: "profiles", id: user.id });
    setUser((current) =>
      current?.id === user.id ? { ...current, avatar_url } : current,
    );
  }
  return (
    <Context.Provider value={{ user, login, logout, updateProfile, isLoading }}>
      <React.Fragment key={user ? identity(user) : "guest"}>
        {user?.must_change_password ? (
          <FirstPassword logout={logout} />
        ) : (
          children
        )}
      </React.Fragment>
    </Context.Provider>
  );
}
export function useAuth() {
  const auth = useContext(Context);
  if (!auth) throw Error("Missing AuthProvider");
  return auth;
}
