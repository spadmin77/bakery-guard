import { loginAddress } from "./loginAddress";
import { createClient } from "@supabase/supabase-js";
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const configured = Boolean(url && key);
export const supabase = createClient(
  url || "https://unconfigured.invalid",
  key || "missing",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
);
const fields: Record<string, string> = {
  profiles: "avatar_url",
  product_menu:
    "name name_am name_om min_stock uom category base_unit_price status photo",
  production_batches:
    "date product_type qty unit_price status submitted_by confirmed_at materials",
  booked_orders:
    "customer_name customer_phone product_type qty unit_price total_price advance_payment remaining_balance additional_note delivery_date status created_by",
  sales_records: "",
  waste_records: "",
  expenses: "date category amount description logged_by",
  store_inventory: "item_name tag uom price qty",
  production_targets: "date product_type target_qty",
  change_requests: "status",
  hub_messages: "message",
  petty_cash: "date type description amount",
  day_locks: "date locked_by",
  role_permissions: "",
};

export async function api(
  action: string,
  value: any = null,
  options: {
    table?: string;
    id?: string;
    replay?: boolean;
    filter?: string;
    offset?: number;
  } = {},
) {
  const { table = "", id, filter, offset = 0 } = options;
  if (action === "account") {
    const email = loginAddress(
      value.phone ?? value.email,
      value.phone !== undefined ? "phone" : "email",
    );
    const { data: code, error } = await supabase.rpc("prepare_staff", {
      staff_name: value.name,
      staff_email: email,
      staff_role: value.role,
    });
    if (error?.code === "PGRST202")
      throw Error(
        "The staff account upgrade is pending. Ask the administrator to apply the password setup migration.",
      );
    if (error) throw Error(error.message);
    // A separate, memory-only client keeps the owner's session intact.
    const temporary = createClient(url, key, {
      auth: {
        storageKey: "staff-" + crypto.randomUUID(),
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    const result = await temporary.auth.signUp({
      email,
      password: value.password,
      options: { data: { bakery_code: code } },
    });
    if (result.error) throw Error(result.error.message);
    if (!result.data.session)
      throw Error(
        "No session issued. Check Supabase email confirmation settings and the staff address.",
      );
    await temporary.auth.signOut({ scope: "local" });
    return true;
  }
  if (action === "call") {
    const { data, error } = await supabase.rpc(table, value);
    if (error) throw Error(error.message);
    return data;
  }
  if (!Object.hasOwn(fields, table)) throw Error("Unknown table");
  const relation = supabase.from(table);
  if (action === "list") {
    const size = ["profiles", "product_menu", "hub_messages"].includes(table)
      ? 16
      : 250;
    const ascending = table === "hub_messages";
    let q = relation
      .select("*")
      .order("created_at", { ascending })
      .order("id", { ascending })
      .range(offset, offset + size - 1);
    if (filter) q = q.eq("status", filter);
    if (table === "sales_records") q = q.is("reversed_at", null);
    const { data, error } = await q;
    if (error) throw Error(error.message);
    return { items: data, more: data.length === size };
  }
  const row = Object.fromEntries(
    fields[table]
      .split(" ")
      .filter((k) => k && Object.hasOwn(value, k))
      .map((k) => [k, value[k]]),
  );
  if (action === "insert" && value.id) row.id = value.id;
  const query = () => {
    if (action === "insert") return relation.insert(row);
    if (!id || !["update", "delete"].includes(action))
      throw Error("Invalid change");
    let q = (action === "delete" ? relation.delete() : relation.update(row)).eq(
      "id",
      id,
    );
    if (table === "store_inventory") q = q.eq("version", value.version);
    return q;
  };
  const { data, error } = await query().select("id").maybeSingle();
  if(error?.code==="23505" && options.replay && action==="insert" && value.id) {
    const existing=await relation.select("id").eq("id",value.id).maybeSingle();
    if(existing.data?.id===value.id)return existing.data;
  }
  if (error) throw Error(error.message);
  if (!data)
    throw Error("Record changed or unavailable. Refresh and try again.");
  return data;
}
