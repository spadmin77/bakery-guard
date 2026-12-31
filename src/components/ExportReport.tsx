import { useEffect, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { useLanguage } from "../hooks/useLanguage";
import { useRealtime } from "../hooks/useRealtime";
import { useBusinessName, useLogo } from "../lib/branding";
import { businessDate, displayDate } from "../lib/business";
import { buildReport, toCsv, type Section } from "../lib/report";

type Row = Record<string, any>;

/** Export button with a date range. Figures match the report on screen. */
export function ExportReport({ from: initialFrom }: { from: string }) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(businessDate());
  const [printing, setPrinting] = useState(false);
  const business = useBusinessName();
  const logo = useLogo();
  const sales = useRealtime<Row[]>("sales_records");
  const production = useRealtime<Row[]>("confirmed_production");
  const expenses = useRealtime<Row[]>("expenses_records");
  const petty = useRealtime<Row[]>("petty_cash");
  const waste = useRealtime<Row[]>("waste_records");
  const menu = useRealtime<Row[]>("product_menu");
  const staff = useRealtime<Row[]>("staff_members");
  const loaded = [sales, production, expenses, petty, waste, menu, staff].every(Boolean);

  useEffect(() => {
    // Removed after printing. Some phones return from print() before the preview is ready.
    const done = () => setPrinting(false);
    window.addEventListener("afterprint", done);
    return () => window.removeEventListener("afterprint", done);
  }, []);

  const within = (rows?: Row[]) => (rows ?? []).filter((r) => r.date >= from && r.date <= to);
  const data = {
    sales: within(sales),
    production: within(production),
    expenses: [...within(expenses), ...within(petty).filter((p) => p.type === "Out")],
    waste: within(waste),
  };
  const validDates = !!from && !!to && from <= to;
  const count = data.sales.length + data.production.length + data.expenses.length + data.waste.length;
  const unsynced = !navigator.onLine || Object.values(data).some((rows) => rows.some((r) => r.queued));
  const ready = loaded && validDates && count > 0;
  const title = `${business} ${t("auditReport")} ${from} – ${to}`;
  const created = () => `${t("created")}: ${new Date().toLocaleString(document.documentElement.lang)}`;

  function open() {
    setFrom(initialFrom);
    setTo(businessDate());
    dialog.current?.showModal();
  }
  function saveSheet() {
    const { summary, details } = buildReport(data, menu!, staff!, t);
    const rows = [
      [business],
      [t("auditReport"), from, to],
      [created()],
      ...[summary, ...details].flatMap((s) => [[], [s.title], ...(s.head.length ? [s.head] : []), ...s.rows]),
    ];
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" }));
    link.download = `report-${from}-to-${to}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    dialog.current?.close();
  }
  function print() {
    flushSync(() => setPrinting(true));
    dialog.current?.close();
    // The page title becomes the suggested PDF file name.
    const previous = document.title;
    document.title = title;
    window.addEventListener("afterprint", () => (document.title = previous), { once: true });
    window.print();
  }

  return (
    <>
      <button type="button" className="secondary" onClick={open}>
        <span className="material-symbols-outlined" aria-hidden>download</span>
        {t("exportReport")}
      </button>
      <dialog ref={dialog} className="dialog export-dialog" aria-labelledby="export-title">
        <div className="section-head">
          <h2 id="export-title">{t("exportReport")}</h2>
          <button type="button" className="icon-button" aria-label={t("close")} onClick={() => dialog.current?.close()}>
            <span className="material-symbols-outlined" aria-hidden>close</span>
          </button>
        </div>
        <div className="export-dates">
          <label>
            {t("fromDate")}
            <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label>
            {t("toDate")}
            <input type="date" value={to} min={from} max={businessDate()} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>
        <p className="hint" role="status">
          {!loaded ? t("loadingReport") : validDates && count ? `${count} ${t("records")}` : t("noReportRecords")}
        </p>
        {ready && unsynced && (
          <p className="notice">
            <span className="material-symbols-outlined" aria-hidden>cloud_off</span>
            {t("exportUnsynced")}
          </p>
        )}
        <div className="export-actions">
          <button type="button" className="action" disabled={!ready} onClick={saveSheet}>
            <span className="material-symbols-outlined" aria-hidden>table_view</span>
            {t("exportSheet")}
          </button>
          <button type="button" className="secondary" disabled={!ready} onClick={print}>
            <span className="material-symbols-outlined" aria-hidden>print</span>
            {t("exportPdf")}
          </button>
        </div>
      </dialog>
      {printing && createPortal(
        <article className="print-report">
          <header>
            <img src={logo} alt="" />
            <div>
              <h1>{business}</h1>
              <p>{t("auditReport")} · {displayDate(from)} – {displayDate(to)}</p>
              <p>{created()}</p>
            </div>
          </header>
          <Printed {...buildReport(data, menu ?? [], staff ?? [], t)} />
        </article>,
        document.body,
      )}
    </>
  );
}

function Printed({ summary, details }: { summary: Section; details: Section[] }) {
  return [summary, ...details]
    .filter((section) => section.rows.length)
    .map(({ title, head, rows }) => (
      <section key={title}>
        <h2>{title}</h2>
        <table>
          {head.length > 0 && (
            <thead>
              <tr>{head.map((h, i) => <th key={i} className={typeof rows[0][i] === "number" ? "number" : ""}>{h}</th>)}</tr>
            </thead>
          )}
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (
                  <td key={j} className={typeof cell === "number" ? "number" : ""}>
                    {typeof cell === "number" ? cell.toLocaleString() : cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    ));
}
