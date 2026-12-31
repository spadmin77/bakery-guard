import { BusinessLogo } from "../components/BusinessLogo";
import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LanguageToggle } from "../components/ui/LanguageToggle";
import { useLanguage } from "../hooks/useLanguage";
import { configured } from "../lib/api";
export function Login() {
  const { login, user } = useAuth();
  const { language, t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(false);
  const labels =
    language === "am"
      ? ["ኢሜይል ወይም ስልክ ቁጥር", "የይለፍ ቃል", "ግባ", "መግባት አልተቻለም"]
      : language === "om"
        ? [
            "Imeelii ykn lakkoofsa bilbilaa",
            "Jecha icciitii",
            "Seeni",
            "Seenuun hin danda’amne",
          ]
        : [
            "Email or phone number",
            "Password",
            "Sign in",
            "Unable to sign in. Check your account and connection.",
          ];
  if (user) return <Navigate to="/dashboard" replace />;
  return (
    <main className="login-view">
      <section className="login-box">
        <form
          className="login-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            const form = new FormData(e.currentTarget);
            setBusy(true);
            setError("");
            try {
              await login(
                String(form.get("email")).trim(),
                String(form.get("password")),
              );
            } catch {
              setError(labels[3]);
            } finally {
              setBusy(false);
            }
          }}
        >
          <LanguageToggle />
          <BusinessLogo />
          <h1>
            {t("bakeryGuard")}
          </h1>
          {!configured && (
            <p role="alert">Supabase configuration is missing.</p>
          )}
          {["email", "password"].map((name, i) => (
            <div className="login-field" key={name}>
              <label htmlFor={"login-" + name}>{labels[i]}</label>
              <input
                required
                id={"login-" + name}
                name={name}
                type={i && !visible ? "password" : "text"}
                autoCapitalize="none"
                autoComplete={i ? "current-password" : "username"}
              />
              {i === 1 && (
                <button
                  type="button"
                  aria-label={t("showPassword")}
                  aria-pressed={visible}
                  title={t("showPassword")}
                  onClick={() => setVisible(!visible)}
                >
                  <span className="material-symbols-outlined" aria-hidden>
                    {visible ? "visibility_off" : "visibility"}
                  </span>
                </button>
              )}
            </div>
          ))}
          {error && <p role="alert">{error}</p>}
          <button
            type="submit"
            disabled={busy || !configured}
            className="action"
          >
            {busy ? "…" : labels[2]}
          </button>
        </form>
      </section>
    </main>
  );
}
