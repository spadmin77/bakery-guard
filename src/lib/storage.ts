import {
  entries,
  enqueue,
  flush,
  preview,
  loadRows,
  saveRows,
  networkError,
} from "./offline";
import { get, set, del } from "idb-keyval";
import { api } from "./api";

const TABLE_MAP = {
  product_menu: "product_menu",
  pending_batches: "production_batches",
  rejected_batches: "production_batches",
  confirmed_production: "production_batches",
  sales_records: "sales_records",
  store_inventory: "store_inventory",
  pending_orders: "booked_orders",
  expenses_records: "expenses",
  change_requests: "change_requests",
  staff_members: "profiles",
  day_locks: "day_locks",
  production_targets: "production_targets",
  waste_records: "waste_records",
  hub_messages: "hub_messages",
  petty_cash: "petty_cash",
  role_permissions: "role_permissions",
};

type TableKey = keyof typeof TABLE_MAP;
type Listener = () => void;
// Use a short in-memory reuse window online. Realtime, writes and reconnects invalidate
// inactive tables and re-fetch active ones regardless of this reuse window.
const reuseMs = 10000;
const snapshots = new Map<string, { rows: unknown[]; at: number }>();
const loading = new Map<string, number>();
let scope: string | undefined;

const listeners = new Map<string, Set<Listener>>();
const versions = new Map<string, number>();
function table(key: string) {
  if (!Object.hasOwn(TABLE_MAP, key)) throw Error("Unknown table key " + key);
  return TABLE_MAP[key as TableKey];
}
async function refresh(key: string) {
  if (!listeners.get(key)?.size) {
    snapshots.delete(key);
    loading.delete(key);
    versions.set(key, (versions.get(key) || 0) + 1);
    return;
  }
  const identity = scope;
  if (!identity) return;
  const version = (versions.get(key) || 0) + 1;
  versions.set(key, version);
  loading.set(key, version);
  try {
    const filter =
      key === "rejected_batches"
        ? "Rejected"
        : key === "confirmed_production"
          ? "Confirmed"
          : key === "pending_batches"
            ? "Pending"
            : undefined;
    const rows: Record<string, any>[] = [];
    const fetchedOnline = navigator.onLine;
    let more = fetchedOnline;
    if (!more) {
      const cached = await loadRows(identity, key);
      if (!cached && key !== "staff_members")
        window.dispatchEvent(
          new CustomEvent("offline-missing", { detail: key }),
        );
      rows.push(...(cached ?? []));
    }
    while (more) {
      const page = await api("list", null, {
        table: table(key),
        filter,
        offset: rows.length,
      });
      if (versions.get(key) !== version) return;
      rows.push(...page.items);
      more = page.more;
    }
    if (versions.get(key) !== version) return;
    if (fetchedOnline && scope === identity) saveRows(identity, key, rows);
    const queue = await entries(identity).catch(() => []);
    if (scope !== identity || versions.get(key) !== version) return;
    snapshots.set(key, {
      rows: preview(key, table(key), rows, queue),
      at: Date.now(),
    });
    listeners.get(key)?.forEach((fn) => fn());
    window.dispatchEvent(
      new CustomEvent("bakery-sync", { detail: { key, ok: true } }),
    );
  } catch {
    const cached = await loadRows(identity, key).catch(() => undefined);
    if (versions.get(key) === version && identity === scope) {
      if (cached && !snapshots.has(key)) {
        snapshots.set(key, { rows: cached, at: 0 });
        listeners.get(key)?.forEach((fn) => fn());
      }
      const previous = snapshots.get(key);
      if (previous) previous.at = 0;
      window.dispatchEvent(
        new CustomEvent("bakery-sync", { detail: { key, ok: false } }),
      );
    }
  } finally {
    if (loading.get(key) === version) loading.delete(key);
  }
}
async function changed(name: string) {
  await Promise.all(
    Object.keys(TABLE_MAP)
      .filter((k) => table(k) === name)
      .map(refresh),
  );
}
const pending = new Map<string, string>();
const busy = new Set<string>();
function switchScope(next?: string) {
  if (next && scope === next) return;
  scope = next;
  snapshots.clear();
  for (const key of loading.keys())
    versions.set(key, (versions.get(key) || 0) + 1);
  loading.clear();
  listeners.clear();
  pending.clear();
  busy.clear();
}
window.addEventListener("session-ended", () => switchScope());
export const storage = {
  switchScope,
  snapshot(key: string, identity: string) {
    return scope === identity ? snapshots.get(key)?.rows : undefined;
  },
  onUpdate(key: string, identity: string, fn: Listener) {
    if (scope !== identity) return () => {};
    const cached = snapshots.get(key);
    const list = listeners.get(key) || new Set<Listener>();
    list.add(fn);
    listeners.set(key, list);
    if (!loading.has(key) && (!cached || Date.now() - cached.at >= reuseMs))
      void refresh(key);
    return () => {
      list.delete(fn);
      // Let an in-flight read finish for fast back/forward navigation.
    };
  },
  changed,
  refreshAll: () => Promise.all([...listeners.keys()].map(refresh)),
  async get<T>(key: string) {
    return await get<T>(key);
  },
  async set(key: string, value: unknown) {
    await set(key, value);
  },
  async remove(key: string) {
    await del(key);
  },
  async sync(retry = false) {
    const current = scope;
    if (!current) return;
    await flush(current, () => scope === current, retry);
  },
  async add(key: TableKey, value: unknown) {
    const current = scope;
    if (!current) throw Error("Sign in first.");
    const data = { id: crypto.randomUUID(), ...(value as Record<string, any>) };
    try {
      if (!navigator.onLine) throw Error("Reconnect to perform this action.");
      await api("insert", data, { table: table(key) });
    } catch (e) {
      if (!networkError(e) || ["day_locks", "staff_members"].includes(key))
        throw e;
      await enqueue(current, table(key), data);
    }
    await changed(table(key));
  },
  async update(key: TableKey, id: string, value: unknown) {
    if (!navigator.onLine) throw Error("Reconnect to edit records.");
    await api("update", value, { table: table(key), id });
    await changed(table(key));
  },
  async delete(key: TableKey, id: string, version?: number) {
    if (!navigator.onLine) throw Error("Reconnect to delete records.");
    await api("delete", { version }, { table: table(key), id });
    await changed(table(key));
  },
  async rpc(name: string, args: Record<string, unknown>) {
    if (!navigator.onLine) throw Error("Reconnect to perform this action.");
    const data = await api("call", args, { table: name });
    await storage.refreshAll();
    return data;
  },
  async stock(args: Record<string, unknown>) {
    const key = JSON.stringify(args);
    if (busy.has(key)) throw Error("Already processing");
    busy.add(key);
    const op = pending.get(key) || crypto.randomUUID();
    pending.set(key, op);
    try {
      const current = scope;
      if (!current) throw Error("Sign in first.");
      let result;
      try {
        result = await storage.rpc("record_stock", { ...args, op });
      } catch (e) {
        if (!networkError(e)) throw e;
        result = await enqueue(current, "record_stock", { ...args, op });
        await refresh("confirmed_production");
      }
      pending.delete(key);
      return result;
    } finally {
      busy.delete(key);
    }
  },
};
