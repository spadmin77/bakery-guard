import { useRegisterSW } from "virtual:pwa-register/react";
import { useLanguage } from "../hooks/useLanguage";

/**
 * A released version waits until every tab is closed, so refreshing alone keeps the old one.
 * This offers it as soon as it is ready, without interrupting anything being typed.
 */
export function UpdateNotice() {
  const { t } = useLanguage();
  const {
    needRefresh: [ready],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      // Tills stay open all day, so look for a new version now and then.
      const check = () => {
        if (navigator.onLine) registration.update().catch(() => {});
      };
      window.setInterval(check, 60 * 60 * 1000);
    },
  });
  if (!ready) return null;
  return (
    <aside className="sync-note" role="status">
      <strong>{t("updateReady")}</strong>
      <button type="button" onClick={() => void updateServiceWorker(true)}>{t("updateNow")}</button>
    </aside>
  );
}
