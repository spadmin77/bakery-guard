import { canOpen, pages, pageNames, type Page } from "../../lib/pages";
import { ActionPanel } from "../../components/ui/ActionPanel";
import { useState } from "react";
import { PageHeader } from "../../components/PageHeader";
import { api } from "../../lib/api";
import { useRealtime } from "../../hooks/useRealtime";
import type { User } from "../../context/AuthContext";
import { useLanguage } from "../../hooks/useLanguage";
import { storage } from "../../lib/storage";
type Member = User & { active: boolean };
export function Staff() {
  const [phone, setPhone] = useState(false);
  const [saving, setSaving] = useState(false);
  const staff = useRealtime<Member[]>("staff_members");
  const { t } = useLanguage();
  const [changing, setChanging] = useState(false);
  async function togglePage(s: Member, page: Page) {
    setChanging(true);
    try {
      await storage.rpc("set_page_access", {member:s.id, page, enabled:!canOpen(s,page)});
    } catch {
      alert(t("syncError"));
    } finally {
      setChanging(false);
    }
  }
  async function toggleReview(s: Member) {
    setChanging(true);
    try {
      await storage.rpc("set_batch_permission", {
        member: s.id,
        enabled: !s.can_review_batches,
      });
    } catch {
      alert(t("syncError"));
    } finally {
      setChanging(false);
    }
  }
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
        <ActionPanel icon="person_add" label={t("addStaff")}>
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
                <option>Manager</option>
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
        </ActionPanel>
        {staff?.map((s) => (
          <section key={s.id} className="staff-member">
            <div className="staff-name">
              <div>
                <strong>{s.name}</strong>
                {s.role === "Manager" && (
                  <label className="batch-permission">
                    <input type="checkbox" role="switch"
                      aria-label={t("reviewBatches") + " · " + s.name}
                      checked={s.can_review_batches !== false}
                      disabled={changing || s.can_review_batches === undefined}
                      onChange={() => toggleReview(s)}
                    />
                    {t("reviewBatches")}
                  </label>
                )}
              </div>
              <span>
                {s.role}{" "}
                {s.must_change_password && "(Password change required)"}{" "}
                {!s.active && "(inactive)"}
              </span>
            </div>
            {s.role !== "Owner" && (
              <div className="staff-actions">
                <button className="secondary" onClick={() => edit(s, false)}>
                  Rename
                </button>
                <button className="secondary" onClick={() => edit(s, true)}>
                  {s.active ? "Suspend" : "Reactivate"}
                </button>
              </div>
            )}
            {s.role !== "Owner" && s.page_access && (
              <details className="page-access">
                <summary>{t("pageAccess")}</summary>
                <div>
                  {pageNames.map(key => (
                    <label key={key}>
                      <input type="checkbox" checked={canOpen(s,key)} disabled={changing}
                        aria-label={s.name+" · "+t(pages[key][1])}
                        onChange={() => togglePage(s,key)} />
                      {t(pages[key][1])}
                    </label>
                  ))}
                </div>
              </details>
            )}
          </section>
        ))}
      </main>
    </div>
  );
}
