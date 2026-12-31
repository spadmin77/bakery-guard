import { Fragment, useState, type ReactNode } from "react";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState, Tag } from "../../components/ui/List";
import { useAuth, type User } from "../../context/AuthContext";
import { useLanguage } from "../../hooks/useLanguage";
import { useRealtime } from "../../hooks/useRealtime";
import { pageNames, pages, type Page } from "../../lib/pages";
import { featureKeys, features, requirement, type FeatureKey, type Permission } from "../../lib/permissions";
import { storage } from "../../lib/storage";
import type { UserRole } from "../../types";

type Member = User & { active: boolean };
type RoleRow = { role: UserRole; permission: Permission; allowed: boolean };
const roles: UserRole[] = ["Manager", "Baker", "Salesperson"];

export function Permissions() {
  const { user } = useAuth();
  const { t } = useLanguage();
  return (
    <div>
      <PageHeader title={t("permissions")} />
      <main className="permissions">
        {user?.permissions ? (
          <Matrix />
        ) : (
          <p className="notice">
            <span className="material-symbols-outlined" aria-hidden>info</span>
            {t("permissionsUpgrade")}
          </p>
        )}
      </main>
    </div>
  );
}

function Matrix() {
  const { language, t } = useLanguage();
  const rows = useRealtime<RoleRow[]>("role_permissions");
  const staff = useRealtime<Member[]>("staff_members");
  const [view, setView] = useState<"role" | "person">("role");
  const [personId, setPersonId] = useState("");
  const [saving, setSaving] = useState("");

  const members = (staff ?? []).filter((s) => s.role !== "Owner");
  const person = members.find((s) => s.id === personId) ?? members[0];
  const changes = Object.keys(person?.permission_overrides ?? {}).length;
  const name = (key: Permission) =>
    key in pages ? t(pages[key as Page][1]) : features[key as FeatureKey].label[language];
  const byRole = (role: UserRole) => (key: Permission) =>
    !!rows?.find((r) => r.role === role && r.permission === key)?.allowed;
  const byPerson = (key: Permission) =>
    person?.permission_overrides?.[key] ?? byRole(person.role)(key);

  async function save(id: string, call: string, args: Record<string, unknown>) {
    if (saving) return;
    setSaving(id);
    try {
      await storage.rpc(call, args);
    } catch (e) {
      alert(e instanceof Error ? e.message : t("syncError"));
    } finally {
      setSaving("");
    }
  }

  /** The first switched-off permission this one depends on, if any. */
  function blocker(key: Permission, allowed: (key: Permission) => boolean): Permission | undefined {
    const parent = requirement(key);
    if (!parent) return undefined;
    return blocker(parent, allowed) ?? (allowed(parent) ? undefined : parent);
  }

  function cell(who: string, key: Permission, allowed: (key: Permission) => boolean, call: string, target: object) {
    const id = who + key;
    const blocked = blocker(key, allowed);
    const on = allowed(key) && !blocked;
    return (
      <button
        type="button"
        role="switch"
        className="yes-no"
        aria-checked={on}
        aria-label={who + " · " + name(key)}
        aria-busy={saving === id}
        disabled={!!blocked}
        title={blocked && t("needs") + ": " + name(blocked)}
        onClick={() => save(id, call, { ...target, permission: key, enabled: !on })}
      >
        {blocked && blocked in pages ? t("pageOff") : on ? t("yes") : t("no")}
      </button>
    );
  }

  const columns =
    view === "role"
      ? [
          { head: "Owner", className: "owner-column", cell: (): ReactNode => t("yes") },
          ...roles.map((role) => ({
            head: role as string,
            className: "",
            cell: (key: Permission): ReactNode =>
              cell(role, key, byRole(role), "set_role_permission", { staff: role }),
          })),
        ]
      : [
          {
            head: t("roleSetting"),
            className: "",
            cell: (key: Permission): ReactNode => (byRole(person.role)(key) ? t("yes") : t("no")),
          },
          {
            head: person?.name ?? "",
            className: "",
            cell: (key: Permission): ReactNode => (
              <>
                {cell(person.name, key, byPerson, "set_person_permission", { member: person.id })}
                {key in (person.permission_overrides ?? {}) && <Tag tone="warn">{t("changed")}</Tag>}
              </>
            ),
          },
        ];

  const table = (title: string, first: string, keys: Permission[]) => (
    <Fragment key={title}>
      <h2>{title}</h2>
      <div className="matrix">
        <table aria-label={title} data-view={view}>
          <thead>
            <tr>
              <th scope="col">{first}</th>
              {columns.map((c) => (
                <th scope="col" key={c.head} className={c.className}>{c.head}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {keys.map((key) => {
              const parent = requirement(key);
              return (
                <tr key={key}>
                  <th scope="row">
                    {name(key)}
                    {parent && <small>{t("needs")}: {name(parent)}</small>}
                  </th>
                  {columns.map((c) => (
                    <td key={c.head} className={c.className}>{c.cell(key)}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Fragment>
  );

  if (!rows || !staff) return null;
  return (
    <>
      <div className="permission-bar">
        <div className="periods">
          <button type="button" aria-pressed={view === "role"} onClick={() => setView("role")}>{t("byRole")}</button>
          <button type="button" aria-pressed={view === "person"} onClick={() => setView("person")}>{t("byPerson")}</button>
        </div>
        {view === "person" && person && (
          <>
            <select aria-label={t("person")} value={person.id} onChange={(e) => setPersonId(e.target.value)}>
              {members.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {s.role}{!s.active && " (inactive)"}
                </option>
              ))}
            </select>
            {changes > 0 && (
              <button
                type="button"
                className="secondary"
                onClick={() => save("reset", "reset_person_permissions", { member: person.id })}
              >
                {t("useRoleSettings")} ({changes})
              </button>
            )}
          </>
        )}
      </div>
      {view === "person" && !person ? (
        <EmptyState icon="group">{t("noStaffYet")}</EmptyState>
      ) : (
        <>
          <p className="hint">
            {t("permissionHint")} {view === "person" && t("personHint")}
          </p>
          {table(t("pageAccess"), t("page"), pageNames)}
          {table(t("features"), t("action"), featureKeys)}
          <p className="hint">{t("permissionNote")}</p>
        </>
      )}
    </>
  );
}
