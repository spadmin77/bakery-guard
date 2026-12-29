import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LanguageToggle } from "../components/ui/LanguageToggle";
import { useLanguage } from "../hooks/useLanguage";
import { configured, supabase } from "../lib/api";
export function Login() {
  const { login, user } = useAuth();
  const { language } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [register, setRegister] = useState(false);
  const [notice, setNotice] = useState("");
  const labels =
    language === "am"
      ? ["ኢሜይል", "የይለፍ ቃል", "ግባ", "መግባት አልተቻለም"]
      : language === "om"
        ? ["Imeelii", "Jecha icciitii", "Seeni", "Seenuun hin danda’amne"]
        : [
            "Email",
            "Password",
            "Sign in",
            "Unable to sign in. Check your account and connection.",
          ];
  if (user) return <Navigate to="/dashboard" replace />;
  return (
    <main className="login-view">
      <section className="login-box">
        <img className="bread-photo" src="/bread.jpg" alt="" />
        <form
          className="login-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            const form = new FormData(e.currentTarget);
            setBusy(true);
            setError("");
            try {
              if (register) {
                const { error } = await supabase.auth.signUp({
                  email: String(form.get("email")).trim(),
                  password: String(form.get("password")),
                  options: {
                    emailRedirectTo: window.location.origin + "/login",
                  },
                });
                if (error) throw error;
                setNotice(
                  "Check your email to verify your address, then sign in.",
                );
                setRegister(false);
                return;
              }
              await login(
                String(form.get("email")).trim(),
                String(form.get("password")),
              );
            } catch {
              setError(
                register
                  ? "Registration failed. Check your approved email with the owner."
                  : labels[3],
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <LanguageToggle />
          <img className="w-16" src="/bakery.svg" alt="" />
          <h1 className="font-bold text-2xl">
            {import.meta.env.VITE_BUSINESS_NAME}
          </h1>
          {register && (
            <p>
              Use the email address approved by the bakery. Choose at least 12
              characters.
            </p>
          )}
          {notice && <p role="status">{notice}</p>}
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
                type={name}
                minLength={register && i ? 12 : undefined}
                autoComplete={
                  i
                    ? register
                      ? "new-password"
                      : "current-password"
                    : "username"
                }
              />
            </label>
          ))}
          {error && <p role="alert">{error}</p>}
          <button
            type="submit"
            disabled={busy || !configured}
            className="rounded-xl bg-amber-400 w-full p-3 font-bold"
          >
            {busy ? "…" : register ? "Register" : labels[2]}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setRegister(!register);
              setNotice("");
              setError("");
            }}
          >
            {register ? "Back to sign in" : "Register an approved email"}
          </button>
        </form>
      </section>
    </main>
  );
}
