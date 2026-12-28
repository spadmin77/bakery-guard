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
};

type TableKey = keyof typeof TABLE_MAP;
type Listener = (rows: any[]) => void;
const listeners = new Map<string, Set<Listener>>();
const versions = new Map<string, number>();
function table(key: string) {
  if (!Object.hasOwn(TABLE_MAP, key)) throw Error("Unknown table key " + key);
  return TABLE_MAP[key as TableKey];
}
async function refresh(key: string) {
  if (!listeners.get(key)?.size) return;
  const version = (versions.get(key) || 0) + 1;
  versions.set(key, version);
  try {
    const filter =
      key === "rejected_batches"
        ? "Rejected"
        : key === "confirmed_production"
          ? "Confirmed"
          : key === "pending_batches"
            ? "Pending"
            : undefined;
    const rows: unknown[] = [];
    let more = true;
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
    listeners.get(key)?.forEach((fn) => fn(rows));
    window.dispatchEvent(
      new CustomEvent("bakery-sync", { detail: { key, ok: true } }),
    );
  } catch {
    if (versions.get(key) === version)
      window.dispatchEvent(
        new CustomEvent("bakery-sync", { detail: { key, ok: false } }),
      );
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
window.addEventListener("session-ended", () => {
  pending.clear();
  busy.clear();
});
export const storage = {
  onUpdate(key: string, fn: Listener) {
    const list = listeners.get(key) || new Set<Listener>();
    list.add(fn);
    listeners.set(key, list);
    void refresh(key);
    return () => {
      list.delete(fn);
      if (!list.size) versions.set(key, (versions.get(key) || 0) + 1);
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
  async add(key: TableKey, value: unknown) {
    await api("insert", value, { table: table(key) });
    await changed(table(key));
  },
  async update(key: TableKey, id: string, value: unknown) {
    await api("update", value, { table: table(key), id });
    await changed(table(key));
  },
  async delete(key: TableKey, id: string, version?: number) {
    await api("delete", {version}, { table: table(key), id });
    await changed(table(key));
  },
  async rpc(name: string, args: Record<string, unknown>) {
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
      const result = await storage.rpc("record_stock", { ...args, op });
      pending.delete(key);
      return result;
    } finally {
      busy.delete(key);
    }
  },
};
