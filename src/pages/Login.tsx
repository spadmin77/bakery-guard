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
                const { data, error } = await supabase.auth.signUp({
                  email: String(form.get("email")).trim(),
                  password: String(form.get("password")),
                  options: {
                    data: { bakery_code: String(form.get("code")).trim() },
                  },
                });
                if (error) throw error;
                if (!data.session) throw Error("No session");
                return;
              }
              await login(
                String(form.get("email")).trim(),
                String(form.get("password")),
              );
            } catch {
              setError(
                register
                  ? "Owner setup failed. Check your reserved email, setup code and Supabase settings."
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
            <label>
              Owner setup code
              <input
                type="password"
                name="code"
                required
                autoComplete="off"
                className="block border rounded-lg w-full"
              />
              <small>
                Use the reserved email and a password of at least 12 characters.
              </small>
            </label>
          )}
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
            {busy ? "…" : register ? "Create owner account" : labels[2]}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setRegister(!register);
              setError("");
            }}
          >
            {register ? "Back to sign in" : "Set up owner account"}
          </button>
        </form>
      </section>
    </main>
  );
}
