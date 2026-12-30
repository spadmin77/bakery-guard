import { supabase } from "../lib/api";
import {
  BusinessLogo,
  LogoEditor,
  NameEditor,
} from "../components/BusinessLogo";
import { ActionPanel } from "../components/ui/ActionPanel";
import { squarePhoto } from "../lib/photo";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../context/NotificationContext";
import { useLanguage } from "../hooks/useLanguage";
import type { TranslationContent } from "../translations";
import { PageHeader } from "../components/PageHeader";

import { useAuth } from "../context/AuthContext";
import { vibrateShort } from "../lib/haptics";

type Theme = "light" | "dark" | "system";

export const Settings: React.FC = () => {
  const { t } = useLanguage();
  const { user, logout, updateProfile } = useAuth();
  const navigate = useNavigate();
  const { notificationPermission, requestPermission } = useNotifications();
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

  const themeOptions = [
    {
      id: "light",
      label: t("light"),
      icon: "light_mode",
      color: "text-amber-500",
      bg: "bg-amber-500/10",
    },
    {
      id: "dark",
      label: t("dark_theme"),
      icon: "dark_mode",
      color: "text-indigo-400",
      bg: "bg-indigo-500/10",
    },
    {
      id: "system",
      label: t("system"),
      icon: "desktop_windows",
      color: "text-slate-500",
      bg: "bg-slate-500/10",
    },
  ];

  return (
    <div>
      <PageHeader title={t("settings")} />
      <main className="settings-list">
        <section className="panel">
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
            {user?.avatar_url && (
              <button
                className="secondary"
                title={t("deletePhoto")}
                aria-label={t("deletePhoto")}
                onClick={() => {
                  if (confirm(t("confirmDeletePhoto")))
                    updateProfile({ avatar_url: null }).catch(() =>
                      alert(t("syncError")),
                    );
                }}
              >
                <span className="material-symbols-outlined">delete</span>
              </button>
            )}
            <button className="secondary" onClick={logout}>
              {t("logout")}
            </button>
          </div>
          {user?.role === "Owner" && (
            <div className="setting-line">
              <h2>{t("management")}</h2>
              <button className="secondary" onClick={() => navigate("/staff")}>
                {t("staff")}
                <span className="material-symbols-outlined" aria-hidden>
                  chevron_right
                </span>
              </button>
            </div>
          )}
        </section>
        <section className="panel">
          <div className="setting-line">
            <h2>{t("appearance")}</h2>
            <div className="theme-list" style={{ marginBottom: 0 }}>
              {themeOptions.map((opt) => (
                <button
                  key={opt.id}
                  aria-pressed={theme === opt.id}
                  onClick={() => handleThemeChange(opt.id as Theme)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="setting-line">
            <div>
              <h2>{t("notifications")}</h2>
              <p>
                {notificationPermission === "granted"
                  ? t("notificationsEnabledHint")
                  : t("notificationsDisabledHint")}
              </p>
            </div>
            {notificationPermission !== "granted" && (
              <button className="secondary" onClick={requestPermission}>
                {t("enableNotifications")}
              </button>
            )}
          </div>
        </section>

        <ActionPanel icon="bug_report" label={t("reportIssue")}>
          <div className="grid gap-4">
            <select
              aria-label={t("issueType")}
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
            >
              {["Bug", "Improvement", "Other"].map((type) => (
                <option key={type} value={type}>
                  {t(type.toLowerCase() as keyof TranslationContent)}
                </option>
              ))}
            </select>
            <textarea
              aria-label={t("message")}
              placeholder={t("reportIssueDesc")}
              disabled={isSending}
              maxLength={3000}
              value={reportMessage}
              onChange={(e) => {setReportStatus(""); setReportMessage(e.target.value);}}
            />
            <button
              className="action"
              disabled={isSending || !reportMessage.trim()}
              onClick={handleSendReport}
            >
              {isSending ? "Sending…" : t("sendReport")}
            </button>
            {reportStatus && <p role="status">{reportStatus}</p>}
          </div>
        </ActionPanel>
        <section className="panel setting-line settings-business">
          <div>
            <h2>{t("bakeryGuard")}</h2>
            <p>
              {import.meta.env.VITE_TIME_ZONE} · {t("etb")}
            </p>
          </div>
          <BusinessLogo />
          {user?.role === "Owner" && (
            <>
              <NameEditor />
              <LogoEditor />
            </>
          )}
        </section>
      </main>
    </div>
  );
};
