import { canOpen, pages, pageNames, type Page } from "../../lib/pages";
import { useState } from "react";
import { PageHeader } from "../../components/PageHeader";
import { useRealtime } from "../../hooks/useRealtime";
import type { User } from "../../context/AuthContext";
import { useLanguage } from "../../hooks/useLanguage";
import { storage } from "../../lib/storage";
type Member = User & { active: boolean };
export function Permissions() {
  const staff = useRealtime<Member[]>("staff_members");
  const { t } = useLanguage();
  const [changing, setChanging] = useState(false);
  async function togglePage(s: Member, page: Page) {
    setChanging(true);
    try {
      await storage.rpc("set_page_access", {
        member: s.id,
        page,
        enabled: !canOpen(s, page),
      });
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

  const members = staff?.filter((s) => s.role !== "Owner");
  return (
    <div>
      <PageHeader title={t("permissions")} />
      <main className="staff-list">
        {members?.length === 0 && (
          <p className="panel">Add staff to assign permissions.</p>
        )}
        {members?.map((s) => (
          <section key={s.id} className="staff-member permission-card">
            <div>
              <strong>{s.name}</strong> · {s.role}
              {!s.active && " (inactive)"}
            </div>
            {s.page_access ? (
              <div className="page-access">
                <h2>{t("pageAccess")}</h2>
                <div>
                  {pageNames.map((key) => (
                    <label key={key}>
                      <input
                        type="checkbox"
                        checked={canOpen(s, key)}
                        disabled={changing}
                        aria-label={s.name + " · " + t(pages[key][1])}
                        onChange={() => togglePage(s, key)}
                      />
                      {t(pages[key][1])}
                    </label>
                  ))}
                </div>
              </div>
            ) : (
              <p>Apply the page access migration to manage pages.</p>
            )}
            {s.role === "Manager" && (
              <label className="batch-permission">
                <input
                  type="checkbox"
                  role="switch"
                  aria-label={t("reviewBatches") + " · " + s.name}
                  checked={s.can_review_batches !== false}
                  disabled={changing || s.can_review_batches === undefined}
                  onChange={() => toggleReview(s)}
                />
                {t("reviewBatches")}
              </label>
            )}
          </section>
        ))}
      </main>
    </div>
  );
}
