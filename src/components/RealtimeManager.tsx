import { useEffect, useState } from "react";
import { storage } from "../lib/storage";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
export function RealtimeManager() {
  const { user } = useAuth();
  const [failed, setFailed] = useState<string[]>([]);
  useEffect(() => {
    if (!user) return;
    function sync(e: Event) {
      const { ok, key } = (e as CustomEvent).detail;
      setFailed((old) =>
        ok ? old.filter((k) => k !== key) : [...new Set([...old, key])],
      );
    }
    window.addEventListener("bakery-sync", sync);
    window.addEventListener("online", storage.refreshAll);
    let previous = -1;
    let active = true;
    let checking = false;
    async function check() {
      if (checking || document.hidden) return;
      checking = true;
      try {
        const revision = await api("revision");
        if (!active) return;
        setFailed((old) =>
          old.includes("server") ? old.filter((k) => k !== "server") : old,
        );
        if (previous !== revision) {
          previous = revision;
          await storage.refreshAll();
        }
      } catch {
        if (active)
          setFailed((old) =>
            old.includes("server") ? old : [...old, "server"],
          );
      } finally {
        checking = false;
      }
    }
    const poll = setInterval(check, 10000);
    const full = setInterval(() => {
      if (!document.hidden) void storage.refreshAll();
    }, 60000);
    document.addEventListener("visibilitychange", check);
    void check();
    return () => {
      document.removeEventListener("visibilitychange", check);
      clearInterval(poll);
      window.removeEventListener("bakery-sync", sync);
      window.removeEventListener("online", storage.refreshAll);
      active = false;
      clearInterval(full);
    };
  }, [user]);
  return failed.length ? (
    <button
      className="fixed top-0 left-0 z-[9999] bg-red-800 text-white w-full"
      onClick={() => void storage.refreshAll()}
    >
      Data may be outdated. Tap to retry.
    </button>
  ) : null;
}
