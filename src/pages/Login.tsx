import { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LanguageToggle } from "../components/ui/LanguageToggle";
import { useLanguage } from "../hooks/useLanguage";
import { api } from "../lib/api";
export function Login() {
  const { login, user } = useAuth();
  const { language } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [setup, setSetup] = useState<boolean>();
  useEffect(() => {
    fetch("/api/guard")
      .then((r) => r.json())
      .then((r) => {
        if (typeof r.required !== "boolean") throw Error();
        setSetup(r.required);
      })
      .catch(() =>
        setError(
          "Service unavailable. Check the deployment configuration and retry.",
        ),
      );
  }, []);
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
              if (setup) {
                await api("setup", Object.fromEntries(form));
                setSetup(false);
              }
              await login(
                String(form.get("email")).trim(),
                String(form.get("password")),
              );
            } catch (e) {
              setError(setup && e instanceof Error ? e.message : labels[3]);
              setBusy(false);
            }
          }}
        >
          <LanguageToggle />
          <img className="w-16" src="/bakery.svg" alt="" />
          <h1 className="font-bold text-2xl">
            {import.meta.env.VITE_BUSINESS_NAME}
          </h1>
          {setup && (
            <>
              <h2 className="font-bold">Create the first owner</h2>
              <label className="block">
                Private owner setup code
                <input
                  name="code"
                  type="password"
                  className="block border rounded-lg p-3 w-full"
                  autoComplete="off"
                  required
                />
              </label>
              <label className="block">
                Owner name
                <input
                  name="name"
                  className="block border rounded-lg p-3 w-full"
                  required
                  maxLength={100}
                />
              </label>
              <p className="text-sm">
                Choose a password with at least 12 characters. Keep your
                password safe.
              </p>
            </>
          )}
          {["email", "password"].map((name, i) => (
            <label className="block" key={name}>
              {labels[i]}
              <input
                required
                className="block border rounded-lg p-3 w-full"
                name={name}
                type={name}
                minLength={setup && i ? 12 : undefined}
                autoComplete={
                  i ? (setup ? "new-password" : "current-password") : "username"
                }
              />
            </label>
          ))}
          {error && <p role="alert">{error}</p>}
          <button
            disabled={busy || setup === undefined}
            className="rounded-xl bg-amber-400 w-full p-3 font-bold"
          >
            {busy ? "…" : setup ? "Create owner" : labels[2]}
          </button>
        </form>
      </section>
    </main>
  );
}
