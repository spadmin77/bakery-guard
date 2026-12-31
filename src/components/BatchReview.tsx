import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../hooks/useLanguage";
import { useRealtime } from "../hooks/useRealtime";
import { vibrateConfirm } from "../lib/haptics";
import { can, canApproveBatch } from "../lib/permissions";
import { storage } from "../lib/storage";
import { EmptyState } from "./ui/List";

type Batch = {
  id: string;
  date?: string;
  product_type: string;
  qty: number;
  submitted_by?: string | null;
  materials?: { id: string; item_name: string; qty: number; uom: string }[];
};

/** Batches waiting for approval. Buttons appear for people who may review them. */
export function BatchReview() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const pending = useRealtime<Batch[]>("pending_batches");
  const staff = useRealtime<{ id: string; name: string }[]>("staff_members");
  const reviews = can(user, "batches.review");
  const batches = [...(pending ?? [])].sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  async function review(batch: Batch, status: "Confirmed" | "Rejected") {
    if (status === "Rejected" && !window.confirm(t("decline") + "?")) return;
    vibrateConfirm();
    try {
      await storage.update("pending_batches", batch.id, {
        status,
        ...(status === "Confirmed" && { confirmed_at: new Date().toISOString() }),
      });
    } catch (e) {
      alert(e instanceof Error ? e.message : t("syncError"));
    }
  }

  return (
    <section className="space-y-4">
      <h2>{t("pendingApprovals")}</h2>
      <div className="space-y-4">
        {batches.length === 0 ? (
          <EmptyState icon="task_alt">{t("noPendingApprovals")}</EmptyState>
        ) : (
          batches.map((batch) => (
            <div key={batch.id} className="batch-row">
              <div>
                <h3>{batch.product_type}</h3>
                <p>
                  {batch.qty} {t("units")} ·{" "}
                  {staff?.find((s) => s.id === batch.submitted_by)?.name || t("staff")}
                </p>
                {batch.materials?.map((m) => (
                  <small key={m.id} className="block">
                    {m.item_name} · −{m.qty} {m.uom}
                  </small>
                ))}
                {reviews && !canApproveBatch(user, batch) && (
                  <small className="block">{t("needsOtherReviewer")}</small>
                )}
              </div>
              {reviews && (
                <div className="batch-buttons">
                  <button className="secondary" onClick={() => review(batch, "Rejected")}>
                    {t("decline")}
                  </button>
                  {canApproveBatch(user, batch) && (
                    <button className="action" onClick={() => review(batch, "Confirmed")}>
                      {t("approve")}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
