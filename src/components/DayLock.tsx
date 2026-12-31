import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../hooks/useLanguage";
import { useRealtime } from "../hooks/useRealtime";
import { businessDate } from "../lib/business";
import { vibrateConfirm } from "../lib/haptics";
import { can } from "../lib/permissions";
import { storage } from "../lib/storage";

/** Shows whether the business day is open, with the button this person may use. */
export function DayLock() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const locks = useRealtime<{ id: string; date: string; created_at: string }[]>("day_locks");
  if (!locks) return null;
  const lock = locks.find((l) => l.date === businessDate());
  const reopens = can(user, "day.reopen");

  async function toggle() {
    if (!lock && !reopens && !window.confirm(t("confirmLockDay"))) return;
    vibrateConfirm();
    try {
      if (lock) await storage.delete("day_locks", lock.id);
      else
        await storage.add("day_locks", {
          id: crypto.randomUUID(),
          date: businessDate(),
          locked_by: user?.id,
        });
    } catch (e) {
      alert(e instanceof Error ? e.message : t("syncError"));
    }
  }

  return (
    <div className="shop-line">
      <span className={lock ? "closed" : "open"}>
        {lock ? t("shopClosed") : t("shopOpen")}{" "}
        {lock && <small>{new Date(lock.created_at).toLocaleTimeString()}</small>}
      </span>
      {(lock ? reopens : can(user, "day.close")) && (
        <button type="button" className="secondary" onClick={toggle}>
          <span className="material-symbols-outlined" aria-hidden>
            {lock ? "lock_open" : "lock"}
          </span>
          {lock ? t("unlockDay") : t("lockDay")}
        </button>
      )}
    </div>
  );
}
