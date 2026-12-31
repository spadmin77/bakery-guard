import { useState } from "react";
import { PageHeader } from "../../components/PageHeader";
import { api } from "../../lib/api";
import { useRealtime } from "../../hooks/useRealtime";
import { useAuth, type User } from "../../context/AuthContext";
import { useLanguage } from "../../hooks/useLanguage";
import { storage } from "../../lib/storage";
type Member = User & { active: boolean };
export function Staff() {
  const [adding, setAdding] = useState(false);
  const [phone, setPhone] = useState(false);
  const [saving, setSaving] = useState(false);
  const staff = useRealtime<Member[]>("staff_members");
  const { t } = useLanguage();
  const { user } = useAuth();
  // Others who manage staff handle bakers and salespeople only.
  const owner = user?.role === "Owner";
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
      <PageHeader title={t("staff")}>
        <button
          type="button"
          className="action staff-add"
          aria-controls="add-staff"
          aria-expanded={adding}
          title={adding ? t("cancel") : t("addStaff")}
          aria-label={t("addStaff")}
          onClick={() => setAdding(!adding)}
        >
          <span className="material-symbols-outlined" aria-hidden>
            {adding ? "close" : "person_add"}
          </span>
          {adding ? t("cancel") : t("addStaff")}
        </button>
      </PageHeader>
      <main className="staff-list">
        <div className="panel" hidden={!adding} id="add-staff">
          <form
            className="staff-form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (saving) return;
              setSaving(true);
              const form = e.currentTarget;
              try {
                await api("account", Object.fromEntries(new FormData(form)));
                form.reset();
                setPhone(false);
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
              Sign in with
              <select
                className="block w-full border rounded p-2"
                value={phone ? "phone" : "email"}
                onChange={(e) => setPhone(e.target.value === "phone")}
              >
                <option value="email">Email</option>
                <option value="phone">Phone number</option>
              </select>
            </label>
            <label className="block">
              {phone ? "Phone number" : "Email"}
              <input
                key={phone ? "phone" : "email"}
                placeholder={phone ? "0912345678 or +251912345678" : undefined}
                className="block w-full border rounded p-2"
                name={phone ? "phone" : "email"}
                type={phone ? "tel" : "email"}
                required
              />
            </label>
            <label className="block">
              Role
              <select name="role" className="block w-full border rounded p-2">
                <option>Baker</option>
                <option>Salesperson</option>
                {owner && <option>Manager</option>}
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
                minLength={6}
              />
            </label>
            <p>
              Use at least 6 characters. Share it privately with this person
              only.
            </p>
            <button
              disabled={saving}
              className="bg-amber-400 text-black p-3 rounded-lg font-bold"
            >
              {saving ? "Creating…" : "Create account"}
            </button>
          </form>
        </div>
        {staff?.map((s) => (
          <section key={s.id} className="staff-member">
            <span className="avatar" aria-hidden>{s.name.trim()[0]?.toUpperCase()}</span>
            <div className="staff-name">
              <div>
                <strong>{s.name}</strong>
              </div>
              <span>
                {s.role}{" "}
                {s.must_change_password && "(Password change required)"}{" "}
                {!s.active && "(inactive)"}
              </span>
            </div>
            {(owner ? s.role !== "Owner" : s.role !== "Manager" && s.id !== user?.id) && (
              <div className="staff-actions">
                <button className="secondary" onClick={() => edit(s, false)}>
                  Rename
                </button>
                <button className="secondary" onClick={() => edit(s, true)}>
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
