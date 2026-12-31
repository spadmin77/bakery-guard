import { get, set, update, del, keys, delMany } from "idb-keyval";
import { api, supabase } from "./api";
import { businessDate } from "./business";
import type { User } from "../context/AuthContext";

const project = "bakery:v1:" + import.meta.env.VITE_SUPABASE_URL + ":";
const owner = (scope: string) => scope.split(":")[0];
const bucket = (scope: string) => project + owner(scope) + ":outbox";
const snapshotKey = (scope: string, key: string) =>
  project + owner(scope) + ":data:" + scope + ":" + key;
type Row = Record<string, any>;
export type Entry = {
  id: string;
  table: string;
  data: Row;
  at: string;
  day: string;
  error?: string;
};
export const profileKey = (id: string) => project + id + ":profile";
export function remember(user: User) {
  if (!user.must_change_password)
    void set(profileKey(user.id), user).catch(() => {});
}
export async function forget(id: string) {
  const prefix = project + id + ":data:";
  await del(profileKey(id));
  await delMany(
    (await keys()).filter((k) => typeof k === "string" && k.startsWith(prefix)),
  );
}
export function saveRows(scope: string, key: string, rows: Row[]) {
  if (key !== "staff_members")
    void set(snapshotKey(scope, key), rows).catch(() => {});
}
export const loadRows = (scope: string, key: string) =>
  get<Row[]>(snapshotKey(scope, key));
export async function entries(scope: string) {
  return (await get<Entry[]>(bucket(scope))) ?? [];
}
function notify() {
  window.dispatchEvent(new Event("outbox"));
}
const channel =
  typeof BroadcastChannel !== "undefined"
    ? new BroadcastChannel("bakery-outbox")
    : null;
if (channel) channel.onmessage = notify;
async function change(scope: string, fn: (items: Entry[]) => Entry[]) {
  await update<Entry[]>(bucket(scope), (old) => fn(old ?? []));
  notify();
  channel?.postMessage("refresh");
}
export function discard(scope: string, id: string) {
  return change(scope, (items) => items.filter((item) => item.id !== id));
}
const isCall = (table: string) => table === "record_stock" || table === "record_sale";
/** The products in a queued sale or waste entry. */
export const lines = (item: Pick<Entry, "table" | "data">): Row[] =>
  item.table === "record_sale" ? item.data.items : [item.data];
export const networkError = (e: unknown) =>
  !navigator.onLine ||
  (e instanceof Error &&
    /failed to fetch|networkerror|load failed|network request failed/i.test(
      e.message,
    ));
export async function enqueue(scope: string, table: string, data: Row) {
  const id = isCall(table) ? data.op : data.id;
  if (!id) throw Error("A unique operation ID is required.");
  const item: Entry = {
    id,
    table,
    data,
    day: businessDate(),
    at: new Date().toISOString(),
  };
  await change(scope, (items) =>
    items.some((i) => i.id === id) ? items : [...items, item],
  );
  return { queued: true, id };
}

// Overlay pending work without modifying the last server snapshot.
export function preview(
  key: string,
  table: string,
  rows: Row[],
  queue: Entry[],
) {
  if (!queue.length) return rows;
  const next = rows.map((row) => ({ ...row }));
  for (const { table: target, data, id, at } of queue) {
    if (
      target === table &&
      !["confirmed_production", "rejected_batches"].includes(key) &&
      !next.some((r) => r.id === id)
    ) {
      next.unshift({
        created_at: at,
        ...data,
        produced_qty: data.qty,
        queued: true,
      });
    }
    if (!isCall(target) || key !== "confirmed_production") continue;
    for (const line of lines({ table: target, data })) {
      let remaining = Number(line.units);
      for (const row of [...next].reverse()) {
        if (row.product_type !== line.product || !remaining) continue;
        const used = Math.min(remaining, Number(row.qty));
        row.qty -= used;
        remaining -= used;
      }
    }
  }
  return next;
}

const inProgress = new Set<string>();
export async function flush(
  scope: string,
  active: () => boolean,
  retry = false,
) {
  const key = bucket(scope);
  if (!navigator.onLine || inProgress.has(key)) return;
  inProgress.add(key);
  async function run() {
    for (const item of await entries(scope)) {
      if (!active() || !navigator.onLine || (item.error && !retry)) break;
      const session = (await supabase.auth.getSession()).data.session;
      if (!active() || session?.user.id !== owner(scope)) break;
      try {
        if (isCall(item.table)) {
          await api("call", item.data, { table: item.table });
        } else {
          if (item.table === "booked_orders" && item.day !== businessDate())
            throw Error(
              "Order belongs to a previous business day. Review before re-entering.",
            );
          await api("insert", item.data, { table: item.table, replay: true });
        }
        await discard(scope, item.id);
      } catch (e) {
        if (networkError(e)) break;
        const error = e instanceof Error ? e.message : "Check the entry";
        await change(scope, (list) =>
          list.map((i) => (i.id === item.id ? { ...i, error } : i)),
        );
        break;
      }
    }
  }
  try {
    if (navigator.locks) await navigator.locks.request(key, run);
    else await run();
  } finally {
    inProgress.delete(key);
  }
}
