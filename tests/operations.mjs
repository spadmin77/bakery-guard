// Only these tables, writable columns and function arguments cross the HTTP boundary.
// PostgreSQL separately enforces business permissions on the authenticated role.
const fields = {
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
const functions = {
  prepare_staff: "staff_email staff_name staff_role",
  record_stock:
    "op product units expected_price category_name note business_day",
  record_sale: "op items business_day",
  reverse_sale: "sale_id",
  advance_order: "order_key previous business_day",
  set_page_access: "member page enabled",
  set_batch_permission: "member enabled",
  set_role_permission: "staff permission enabled",
  set_person_permission: "member permission enabled",
  reset_person_permissions: "member",
  manage_staff: "member display_name enabled",
  approve_change: "request_id",
};
export function check(ok, message = "Invalid request", status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status });
}
export async function operation(
  tx,
  { action, table, id, value, filter, offset },
) {
  if (action === "call") {
    check(Object.hasOwn(functions, table));
    const keys = functions[table].split(" ");
    const params = keys.map((_, i) => "$" + (i + 1));
    const result = await tx.query(
      "select public." + table + "(" + params.join(",") + ") as result",
      keys.map((k) => value[k] ?? null),
    );
    return result.rows[0].result ?? null;
  }
  check(Object.hasOwn(fields, table));
  if (action === "list") {
    let where = "";
    if (table === "production_batches") {
      check(["Pending", "Confirmed", "Rejected"].includes(filter));
      where =
        filter === "Rejected"
          ? " where status='Rejected'"
          : filter === "Pending"
            ? " where status='Pending'"
            : " where status='Confirmed'";
    }
    if (table === "sales_records") where = " where reversed_at is null";
    const order =
      table === "hub_messages" ? "created_at,id" : "created_at desc,id desc";
    check(
      offset === undefined || (Number.isSafeInteger(offset) && offset >= 0),
    );
    const size = table === "profiles" || table === "product_menu" ? 32 : 500;
    const rows = (
      await tx.query(
        "select to_jsonb(t) as item from public." +
          table +
          " t" +
          where +
          " order by " +
          order +
          " limit $1 offset $2",
        [size + 1, offset ?? 0],
      )
    ).rows.map((r) => r.item);
    let bytes = 0;
    const items = [];
    for (const row of rows) {
      bytes += Buffer.byteLength(JSON.stringify(row)) + 1;
      if (bytes > 3800000 || items.length === size) break;
      items.push(row);
    }
    check(!rows.length || items.length, "Record exceeds response limit", 413);
    return offset === undefined
      ? items
      : { items, more: items.length < rows.length };
  }
  if (table === "store_inventory" && action !== "insert") {
    const current = (
      await tx.query(
        "select version from public.store_inventory where id=$1 for update",
        [id],
      )
    ).rows[0];
    check(
      current && current.version === value?.version,
      "Inventory changed. Reopen the item before editing.",
      409,
    );
  }
  let query, params;
  if (action === "delete") {
    query = "delete from public." + table + " where id=$1 returning id";
    params = [id];
  } else {
    check(action === "insert" || action === "update");
    const cols = fields[table]
      .split(" ")
      .filter((k) => k && Object.hasOwn(value, k));
    check(cols.length > 0);
    if (action === "insert" && value.id) cols.push("id");
    params = cols.map((k) =>
      k === "materials" ? JSON.stringify(value[k]) : value[k],
    );
    if (action === "insert") {
      query =
        "insert into public." +
        table +
        " (" +
        cols.join(",") +
        ") values (" +
        cols.map((_, i) => "$" + (i + 1)).join(",") +
        ") returning id";
    } else {
      params.push(id);
      query =
        "update public." +
        table +
        " set " +
        cols.map((k, i) => k + "=$" + (i + 1)).join(",") +
        " where id=$" +
        params.length +
        " returning id";
    }
  }
  const result = await tx.query(query, params);
  check(result.rows.length === 1, "Record unavailable or access denied", 403);
  return result.rows[0];
}
