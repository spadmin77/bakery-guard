import { BusinessLogo } from "../components/BusinessLogo";
import { useState } from "react";
import { supabase } from "../lib/api";

export function FirstPassword({ logout }: { logout: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <main className="login-view">
      <section className="login-box">
        <form
          className="login-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            const form = new FormData(e.currentTarget);
            const password = String(form.get("password"));
            if (password !== form.get("repeat"))
              return setError("Passwords do not match.");
            setBusy(true);
            setError("");
            try {
              const result = await supabase.auth.updateUser({ password });
              if (result.error) throw result.error;
              await logout();
              window.alert("Password changed. Sign in with your new password.");
            } catch (err) {
              setError(
                err instanceof Error
                  ? err.message
                  : "Unable to change password. Try again.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <BusinessLogo />
          <h1>Change your password</h1>
          <p>
            Replace your temporary password with a unique password of at least 6
            characters. Then sign in again.
          </p>
          <label>
            New password
            <input
              className="block w-full border rounded-lg"
              name="password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
            />
          </label>
          <label>
            Confirm password
            <input
              className="block w-full border rounded-lg"
              name="repeat"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-amber-400 font-bold"
          >
            {busy ? "Saving…" : "Save password"}
          </button>
          <button type="button" disabled={busy} onClick={() => void logout()}>
            Sign out
          </button>
        </form>
      </section>
    </main>
  );
}
