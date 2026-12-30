import { refreshLogo } from "../lib/branding";
import { useEffect, useState } from "react";
import { storage } from "../lib/storage";
import { supabase } from "../lib/api";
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
    let timer: number | undefined;
    const refresh = () => {
      if (document.hidden) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        window.dispatchEvent(new Event("check-member"));
        void storage.refreshAll();
      }, 180);
    };
    const channel = supabase
      .channel("bakery-updates")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "bakery_changes" },
        refresh,
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "business_branding" },
        () => void refreshLogo(),
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") refresh();
      });
    const fallback = window.setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(fallback);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("bakery-sync", sync);
      window.removeEventListener("online", storage.refreshAll);
      void supabase.removeChannel(channel);
    };
  }, [user?.id]);
  return failed.length ? (
    <button
      className="fixed top-0 left-0 z-[9999] bg-red-800 text-white w-full"
      onClick={() => void storage.refreshAll()}
    >
      Data may be outdated. Tap to retry.
    </button>
  ) : null;
}
