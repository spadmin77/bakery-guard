import { can } from "../lib/permissions";
import { supabase } from "../lib/api";
import {
  BusinessLogo,
  LogoEditor,
  NameEditor,
} from "../components/BusinessLogo";
import { ActionPanel } from "../components/ui/ActionPanel";
import { squarePhoto } from "../lib/photo";
import React, { useId, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../context/NotificationContext";
import { useLanguage } from "../hooks/useLanguage";
import type { TranslationContent } from "../translations";
import { PageHeader } from "../components/PageHeader";

import { useAuth } from "../context/AuthContext";
import { vibrateShort } from "../lib/haptics";

type Theme = "light" | "dark" | "system";
const languages = [
  ["en", "English"],
  ["am", "አማርኛ"],
  ["om", "Afaan Oromoo"],
] as const;

export const Settings: React.FC = () => {
  const { t, language, setLanguage } = useLanguage();
  const { user, logout, updateProfile } = useAuth();
  const navigate = useNavigate();
  const { notificationPermission, requestPermission, alertsOn, setAlertsOn } = useNotifications();
  const [theme, setThemeState] = useState<Theme>(() => {
    return (localStorage.getItem("theme") as Theme) || "light";
  });
  const [reportType, setReportType] = useState("Bug");
  const [reportMessage, setReportMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  const handleThemeChange = (newTheme: Theme) => {
    vibrateShort();
    setThemeState(newTheme);
    localStorage.setItem("theme", newTheme);
    window.dispatchEvent(new Event("themechange"));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    vibrateShort();
    try {
      await updateProfile({ avatar_url: await squarePhoto(file, 200) });
    } catch (err) {
      alert(err instanceof Error ? err.message : t("syncError"));
    }
  };
  const [reportStatus, setReportStatus] = useState("");
  async function handleSendReport() {
    if (!reportMessage.trim() || isSending) return;
    setIsSending(true);
    setReportStatus("");
    try {
      const { data, error } = await supabase.functions.invoke("send-report", {
        body: { type: reportType, message: reportMessage.trim() },
      });
      if (error) {
        const details =
          error.context instanceof Response
            ? await error.context.json().catch(() => null)
            : null;
        setReportStatus(
          details?.message ||
            "Unable to send. Check your connection and report setup.",
        );
      } else {
        setReportStatus(data.message);
        setReportMessage("");
      }
    } catch {
      setReportStatus("Unable to send. Please try again.");
    } finally {
      setIsSending(false);
    }
  }

  const themes = [
    { id: "light", label: t("light"), icon: "light_mode" },
    { id: "dark", label: t("dark_theme"), icon: "dark_mode" },
    { id: "system", label: t("system"), icon: "desktop_windows" },
  ] as const;
  const links = [
    { path: "staff", label: t("staff"), icon: "badge", show: can(user, "staff.manage") },
    { path: "permissions", label: t("permissions"), icon: "admin_panel_settings", show: user?.role === "Owner" },
  ].filter((link) => link.show);

  return (
    <div>
      <PageHeader title={t("settings")} />
      <main className="settings-list">
        <Section icon="person" title={t("account")} hint={t("accountHint")}>
          <div className="setting-line">
            <label className="relative cursor-pointer">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt={user.name} />
              ) : (
                <span className="avatar">{user?.name[0]}</span>
              )}
              <input
                type="file"
                className="absolute inset-0 opacity-0 w-full"
                aria-label={t("changePhoto")}
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
              />
              <span className="material-symbols-outlined absolute -bottom-1 -right-1 p-1 bg-primary text-white rounded-full text-sm pointer-events-none">
                photo_camera
              </span>
            </label>
            <div className="account-name">
              <h2>{user?.name}</h2>
              <p>{user?.role}</p>
            </div>
            <div className="setting-buttons">
              {user?.avatar_url && (
                <button
                  type="button"
                  className="icon-button danger"
                  title={t("deletePhoto")}
                  aria-label={t("deletePhoto")}
                  onClick={() => {
                    if (confirm(t("confirmDeletePhoto")))
                      updateProfile({ avatar_url: null }).catch(() => alert(t("syncError")));
                  }}
                >
                  <span className="material-symbols-outlined" aria-hidden>delete</span>
                </button>
              )}
              <button type="button" className="secondary" onClick={logout}>
                <span className="material-symbols-outlined" aria-hidden>logout</span>
                {t("logout")}
              </button>
            </div>
          </div>
        </Section>

        <Section icon="palette" title={t("displaySection")} hint={t("displayHint")}>
          <div className="setting-line">
            <h3>{t("appearance")}</h3>
            <div className="theme-list">
              {themes.map((option) => (
                <button
                  type="button"
                  key={option.id}
                  aria-pressed={theme === option.id}
                  onClick={() => handleThemeChange(option.id)}
                >
                  <span className="material-symbols-outlined" aria-hidden>{option.icon}</span>
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div className="setting-line">
            <h3>{t("languageLabel")}</h3>
            <div className="theme-list">
              {languages.map(([code, name]) => (
                <button
                  type="button"
                  key={code}
                  lang={code}
                  aria-pressed={language === code}
                  onClick={() => {
                    vibrateShort();
                    setLanguage(code);
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        </Section>

        <Section icon="notifications" title={t("notifications")} hint={t("notificationsHint")}>
          <div className="setting-line switch-line">
            <div>
              <h3 id="alerts-label">{t("notificationsSwitch")}</h3>
              <p role="status">{alertsOn ? t("notificationsOn") : t("notificationsOff")}</p>
            </div>
            <button
              type="button"
              role="switch"
              className="switch"
              aria-checked={alertsOn}
              aria-labelledby="alerts-label"
              onClick={() => {
                vibrateShort();
                setAlertsOn(!alertsOn);
              }}
            />
          </div>
          {alertsOn && "Notification" in window && notificationPermission !== "granted" && (
            <div className="setting-line switch-line">
              <div>
                <h3>{t("popups")}</h3>
                {notificationPermission === "denied" && <p>{t("popupsBlocked")}</p>}
              </div>
              {notificationPermission === "default" && (
                <button type="button" className="secondary" onClick={requestPermission}>
                  {t("enableNotifications")}
                </button>
              )}
            </div>
          )}
        </Section>

        {links.length > 0 && (
          <Section icon="groups" title={t("teamSection")} hint={t("teamHint")}>
            {links.map((link) => (
              <button type="button" className="setting-link" key={link.path} onClick={() => navigate("/" + link.path)}>
                <span className="material-symbols-outlined" aria-hidden>{link.icon}</span>
                {link.label}
                <span className="material-symbols-outlined" aria-hidden>chevron_right</span>
              </button>
            ))}
          </Section>
        )}

        <Section icon="storefront" title={t("businessSection")} hint={t("businessHint")}>
          {can(user, "branding.manage") ? (
            <>
              <NameEditor />
              <LogoEditor />
            </>
          ) : (
            <div className="setting-line">
              <h3>{t("bakeryGuard")}</h3>
              <BusinessLogo />
            </div>
          )}
          <div className="setting-line">
            <h3>{t("timeAndCurrency")}</h3>
            <p>
              {import.meta.env.VITE_TIME_ZONE} · {t("etb")}
            </p>
          </div>
        </Section>

        <Section icon="help" title={t("helpSection")} hint={t("reportIssueDesc")}>
          <ActionPanel icon="bug_report" label={t("reportIssue")}>
            <div className="grid gap-3">
              <select aria-label={t("issueType")} value={reportType} onChange={(e) => setReportType(e.target.value)}>
                {["Bug", "Improvement", "Other"].map((type) => (
                  <option key={type} value={type}>
                    {t(type.toLowerCase() as keyof TranslationContent)}
                  </option>
                ))}
              </select>
              <textarea
                aria-label={t("message")}
                placeholder={t("message")}
                disabled={isSending}
                maxLength={3000}
                value={reportMessage}
                onChange={(e) => {
                  setReportStatus("");
                  setReportMessage(e.target.value);
                }}
              />
              <button type="button" className="action" disabled={isSending || !reportMessage.trim()} onClick={handleSendReport}>
                {isSending ? t("sending") : t("sendReport")}
              </button>
              {reportStatus && <p role="status">{reportStatus}</p>}
            </div>
          </ActionPanel>
        </Section>
      </main>
    </div>
  );
};

function Section({ icon, title, hint, children }: { icon: string; title: string; hint: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="settings-section" aria-labelledby={id}>
      <header>
        <span className="material-symbols-outlined" aria-hidden>{icon}</span>
        <div>
          <h2 id={id}>{title}</h2>
          <p>{hint}</p>
        </div>
      </header>
      <div className="panel">{children}</div>
    </section>
  );
}
