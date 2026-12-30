import { BusinessLogo } from "../components/BusinessLogo";
import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LanguageToggle } from "../components/ui/LanguageToggle";
import { useLanguage } from "../hooks/useLanguage";
import { configured } from "../lib/api";
export function Login() {
  const { login, user } = useAuth();
  const { language } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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
          <h1 className="font-bold text-2xl">
            {import.meta.env.VITE_BUSINESS_NAME}
          </h1>
          {!configured && (
            <p role="alert">Supabase configuration is missing.</p>
          )}
          {["email", "password"].map((name, i) => (
            <label className="block" key={name}>
              {labels[i]}
              <input
                required
                className="block border rounded-lg p-3 w-full"
                name={name}
                type={i ? "password" : "text"}
                autoCapitalize="none"
                autoComplete={i ? "current-password" : "username"}
              />
            </label>
          ))}
          {error && <p role="alert">{error}</p>}
          <button
            type="submit"
            disabled={busy || !configured}
            className="rounded-xl bg-amber-400 w-full p-3 font-bold"
          >
            {busy ? "…" : labels[2]}
          </button>
        </form>
      </section>
    </main>
  );
}
