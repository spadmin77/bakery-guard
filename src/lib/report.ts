// Figures shared by the on-screen report and its exported copies.
type Row = Record<string, any>;
export type ReportData = {
  sales: Row[];
  production: Row[];
  /** Recorded expenses plus petty cash paid out */
  expenses: Row[];
  waste: Row[];
};
export type Cell = string | number;
export type Section = { title: string; head: string[]; rows: Cell[][] };

const sum = (rows: Row[], value: (row: Row) => unknown) =>
  rows.reduce((total, row) => total + (Number(value(row)) || 0), 0);
const round = (value: number) => Math.round(value * 100) / 100;

export function reportTotals({ sales, production, expenses, waste }: ReportData, menu: Row[]) {
  const prices = new Map(menu.map((p) => [p.name, Number(p.base_unit_price || 0)]));
  const wasteValue = (w: Row) => Number(w.qty) * Number(w.unit_price ?? prices.get(w.product_type) ?? 0);
  const totalSales = sum(sales, (s) => s.total);
  const totalExp = sum(expenses, (e) => e.amount);
  return {
    wasteValue,
    totalSales,
    totalQty: sum(sales, (s) => s.qty),
    totalProd: sum(production, (p) => p.produced_qty),
    totalExp,
    totalWasteQty: sum(waste, (w) => w.qty),
    totalWasteValue: sum(waste, wasteValue),
    profit: totalSales - totalExp,
  };
}

/** Products sold together share a number. */
export const receiptNumber = (sale: Row) => String(sale.receipt_id ?? sale.id).slice(0, 8).toUpperCase();

/** First business day of the period that ends today. */
export function periodStart(period: "day" | "week" | "month" | "year") {
  const start = new Date();
  if (period === "week") start.setDate(start.getDate() - 6);
  else if (period === "month") start.setMonth(start.getMonth() - 1);
  else if (period === "year") start.setFullYear(start.getFullYear() - 1);
  return start;
}

export function buildReport(
  data: ReportData,
  menu: Row[],
  staff: Row[],
  t: (key: any) => string,
): { summary: Section; details: Section[] } {
  const totals = reportTotals(data, menu);
  const name = (id: string) => staff.find((s) => s.id === id)?.name ?? t("staff");
  const money = (label: string) => `${label} (${t("etb")})`;
  // Some shared labels are written for use inside a sentence.
  const heading = (key: string) => {
    const label = t(key).replace(/:$/, "");
    return label.charAt(0).toUpperCase() + label.slice(1);
  };
  const oldestFirst = (rows: Row[]) =>
    [...rows].sort((a, b) => (a.date + a.created_at).localeCompare(b.date + b.created_at));
  return {
    summary: {
      title: t("summary"),
      head: [],
      rows: [
        [money(t("totalSales")), round(totals.totalSales)],
        [money(t("expenses")), round(totals.totalExp)],
        [money(t("netProfit")), round(totals.profit)],
        [t("unitsSold"), totals.totalQty],
        [`${t("production")} (${t("units")})`, totals.totalProd],
        [`${t("waste")} (${t("units")})`, totals.totalWasteQty],
        [money(t("wasteValue")), round(totals.totalWasteValue)],
      ],
    },
    details: [
      {
        title: t("sales"),
        head: [t("date"), t("product"), t("type"), t("qty"), money(t("price")), money(t("total")), t("soldBy"), t("receipt")],
        rows: oldestFirst(data.sales).map((s) => [
          s.date,
          s.product_type,
          s.order_id ? t("orders") : t("pointOfSale"),
          Number(s.qty),
          Number(s.unit_price),
          Number(s.total),
          s.seller_name || name(s.sold_by),
          receiptNumber(s),
        ]),
      },
      {
        title: t("production"),
        head: [t("date"), t("product"), t("qty"), heading("inStock"), heading("recordedBy")],
        rows: oldestFirst(data.production).map((p) => [
          p.date,
          p.product_type,
          Number(p.produced_qty),
          Number(p.qty),
          name(p.submitted_by),
        ]),
      },
      {
        title: t("expenses"),
        head: [t("date"), t("category"), t("description"), money(t("total")), heading("recordedBy")],
        rows: oldestFirst(data.expenses).map((e) => [
          e.date,
          e.category ?? t("pettyCash"),
          e.description ?? "",
          Number(e.amount),
          e.logged_by ? name(e.logged_by) : "",
        ]),
      },
      {
        title: t("waste"),
        head: [t("date"), t("product"), t("qty"), t("category"), t("reason"), money(t("wasteValue")), heading("recordedBy")],
        rows: oldestFirst(data.waste).map((w) => [
          w.date,
          w.product_type,
          Number(w.qty),
          w.category ?? "",
          w.reason ?? "",
          round(totals.wasteValue(w)),
          name(w.recorded_by),
        ]),
      },
    ],
  };
}

function csvCell(value: Cell) {
  if (typeof value === "number") return String(value);
  // A spreadsheet would run text that starts like a formula.
  const text = /^[=+\-@\t\r]/.test(value) ? "'" + value : value;
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}
export function toCsv(rows: Cell[][]) {
  // The mark at the start lets Excel read Amharic correctly.
  return "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
