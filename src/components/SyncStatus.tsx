import { useState, useEffect } from "react";
import { entries, discard, lines, type Entry } from "../lib/offline";
import { storage } from "../lib/storage";
import { identity, useAuth } from "../context/AuthContext";

function describe({ table, data }: Entry) {
  if (table === "record_sale")
    return "Sale " + lines({ table, data }).map((line) => line.product + " × " + line.units).join(", ");
  const kind = table === "record_stock" ? data.category_name || "Sale" : table.replaceAll("_", " ");
  const name = data.product || data.product_type || data.item_name || data.name || data.category;
  return [kind, name, data.units ?? data.amount ?? data.qty].filter((part) => part != null).join(" ");
}

export function SyncStatus() {
  const { user } = useAuth();
  const scope = user ? identity(user) : "";
  const [online, setOnline] = useState(navigator.onLine);
  const [queue, setQueue] = useState<Entry[]>([]);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function sync(retry = false) {
    if (!navigator.onLine) return;
    setBusy(true);
    try {
      if ((await entries(scope)).length) {
        await storage.sync(retry);
        await storage.refreshAll();
      }
      setError("");
    } catch {
      setError("Sync unavailable. Keep this device and retry.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!scope) return;
    let current = true;
    const update = () =>
      void entries(scope)
        .then((items) => {
          if (current) setQueue(items);
        })
        .catch(() => setError("Local storage unavailable."));
    const connect = () => {
      setOnline(true);
      setMissing(false);
      void sync();
    };
    const disconnect = () => {
      setOnline(false);
      void storage.refreshAll();
    };
    const absent = () => setMissing(true);
    update();
    void sync();
    const timer = window.setInterval(() => void sync(), 30000);
    window.addEventListener("offline", disconnect);
    window.addEventListener("online", connect);
    window.addEventListener("outbox", update);
    window.addEventListener("offline-missing", absent);
    return () => {
      current = false;
      clearInterval(timer);
      window.removeEventListener("offline", disconnect);
      window.removeEventListener("online", connect);
      window.removeEventListener("outbox", update);
      window.removeEventListener("offline-missing", absent);
    };
  }, [scope]);
  const problem = queue[0]?.error;
  if (online && !queue.length && !error) return null;
  return (
    <aside className="sync-note" aria-live="polite">
      <strong>
        {!online
          ? "Offline"
          : problem
            ? "Review required"
            : busy
              ? "Syncing…"
              : "Pending sync"}
      </strong>
      {error && <span>{error}</span>}
      {!online && (
        <span>
          {missing
            ? "Some lists are unavailable. Open them online first."
            : "Using saved data. Reconnect to confirm changes."}
        </span>
      )}
      {!!queue.length && (
        <details open={!!problem}>
          <summary>
            {queue.length} unconfirmed{" "}
            {queue.length === 1 ? "entry" : "entries"}
          </summary>
          {queue.map((item) => (
            <p key={item.id}>
              {new Date(item.at).toLocaleString()} ·{" "}
              {describe(item)}
              {item.error && (
                <>
                  <br />
                  {item.error}{" "}
                  <button
                    disabled={busy}
                    onClick={async () => {
                      if (
                        confirm(
                          "Discard this local entry? Verify the server history first.",
                        )
                      ) {
                        await discard(scope, item.id);
                        await storage.refreshAll();
                        await sync();
                      }
                    }}
                  >
                    Discard local entry
                  </button>
                </>
              )}
            </p>
          ))}
        </details>
      )}
      {online && !!queue.length && (
        <button disabled={busy} onClick={() => void sync(true)}>
          Retry sync
        </button>
      )}
    </aside>
  );
}
