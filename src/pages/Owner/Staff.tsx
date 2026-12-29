import { useState } from "react";
import { PageHeader } from "../../components/PageHeader";
import { api } from "../../lib/api";
import { useRealtime } from "../../hooks/useRealtime";
import type { User } from "../../context/AuthContext";
import { useLanguage } from "../../hooks/useLanguage";
import { storage } from "../../lib/storage";
type Member = User & { active: boolean };
export function Staff() {
  const [saving, setSaving] = useState(false);
  const staff = useRealtime<Member[]>("staff_members");
  const { t } = useLanguage();
  async function edit(s: Member, toggle: boolean) {
    const name = toggle ? s.name : window.prompt("Staff name", s.name)?.trim();
    if (
      !name ||
      (toggle &&
        !window.confirm((s.active ? "Suspend " : "Reactivate ") + s.name + "?"))
    )
      return;
    try {
      await storage.rpc("manage_staff", {
        member: s.id,
        display_name: name,
        enabled: toggle ? !s.active : s.active,
      });
    } catch {
      alert(t("syncError"));
    }
  }
  return (
    <div>
      <PageHeader title={t("staff")} />
      <main className="staff-list">
        <details className="p-4 border rounded-xl">
          <summary className="cursor-pointer font-bold">Add staff</summary>
          <form
            className="space-y-3 mt-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (saving) return;
              setSaving(true);
              const form = e.currentTarget;
              try {
                await api("account", Object.fromEntries(new FormData(form)));
                form.reset();
                alert(
                  "Account created. Share the temporary password privately. Staff must change it before accessing the bakery.",
                );
                await storage.changed("profiles");
              } catch (e) {
                alert(e instanceof Error ? e.message : t("syncError"));
              } finally {
                setSaving(false);
              }
            }}
          >
            <label className="block">
              Name
              <input
                className="block w-full border rounded p-2"
                name="name"
                required
                maxLength={100}
              />
            </label>
            <label className="block">
              Email
              <input
                className="block w-full border rounded p-2"
                name="email"
                type="email"
                required
              />
            </label>
            <label className="block">
              Role
              <select name="role" className="block w-full border rounded p-2">
                <option>Baker</option>
                <option>Salesperson</option>
              </select>
            </label>
            <label className="block">
              Temporary password
              <input
                className="block w-full border rounded p-2"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
              />
            </label>
            <p>
              Use at least 12 characters. Share it privately with this person
              only.
            </p>
            <button
              disabled={saving}
              className="bg-amber-400 text-black p-3 rounded-lg font-bold"
            >
              {saving ? "Creating…" : "Create account"}
            </button>
          </form>
        </details>
        {staff?.map((s) => (
          <section key={s.id} className="border-b py-4 space-y-3">
            <div className="flex justify-between">
              <strong>{s.name}</strong>
              <span>
                {s.role}{" "}
                {s.must_change_password && "(Password change required)"}{" "}
                {!s.active && "(inactive)"}
              </span>
            </div>
            {s.role !== "Owner" && (
              <div className="flex gap-4">
                <button
                  className="border rounded-lg p-2"
                  onClick={() => edit(s, false)}
                >
                  Rename
                </button>
                <button
                  className="border rounded-lg p-2"
                  onClick={() => edit(s, true)}
                >
                  {s.active ? "Suspend" : "Reactivate"}
                </button>
              </div>
            )}
          </section>
        ))}
      </main>
    </div>
  );
}
