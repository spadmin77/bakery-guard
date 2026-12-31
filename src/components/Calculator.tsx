import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useLanguage } from "../hooks/useLanguage";
import { evaluate, grouped, plain, press } from "../lib/calculator";
import { vibrateShort } from "../lib/haptics";

const keys = ["C", "⌫", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "0", ".", "="];
const typed: Record<string, string> = {
  "*": "×", x: "×", "/": "÷", "-": "−", ",": ".", Enter: "=", Backspace: "⌫", Delete: "C", c: "C",
};
const toggle = "toggle-calculator";

/** Header button. The calculator itself lives in the layout, so it stays open between pages. */
export function CalculatorButton() {
  const { t } = useLanguage();
  return (
    <button type="button" className="calculator-button" title={t("calculator")} aria-label={t("calculator")}
      onClick={() => window.dispatchEvent(new Event(toggle))}>
      <span className="material-symbols-outlined" aria-hidden>calculate</span>
    </button>
  );
}

export function Calculator() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [entry, setEntry] = useState("");
  const [sum, setSum] = useState("");
  const [copied, setCopied] = useState(false);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    const change = () => setOpen((now) => !now);
    window.addEventListener(toggle, change);
    return () => window.removeEventListener(toggle, change);
  }, []);
  useEffect(() => {
    if (open) panel.current?.focus();
  }, [open]);
  if (!open) return null;

  // After "=", `sum` holds what was worked out and `entry` the answer.
  const done = sum !== "";
  const answer = evaluate(entry);
  const failed = answer === undefined;

  function close() {
    setOpen(false);
    document.querySelector<HTMLElement>(".calculator-button")?.focus();
  }
  function pressKey(key: string) {
    setCopied(false);
    if (key !== "=") {
      setEntry(press(entry, key, done));
      setSum("");
    } else if (!done && !failed && /\d/.test(entry)) {
      setSum(entry.replace(/[+−×÷]+$/, ""));
      setEntry(plain(answer));
    }
  }
  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") return close();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Enter on Copy or Close uses that button. Elsewhere it works out the answer.
    if (e.key === "Enter" && (e.target as HTMLElement).closest(".calculator-tools")) return;
    const key = typed[e.key] ?? e.key;
    if (!keys.includes(key)) return;
    e.preventDefault();
    pressKey(key);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(plain(answer!).replace("−", "-"));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const names: Record<string, string> = {
    C: t("clearAll"), "⌫": t("deleteDigit"), "÷": t("divide"), "×": t("multiply"), "−": t("subtract"), "+": t("addition"), "=": t("equals"),
  };
  return (
    <section ref={panel} className="calculator" role="dialog" aria-label={t("calculator")} tabIndex={-1} onKeyDown={onKeyDown}>
      <div className="calculator-tools">
        <h2>{t("calculator")}</h2>
        <button type="button" className="icon-button" disabled={failed} title={t("copyAnswer")} aria-label={t("copyAnswer")} onClick={copy}>
          <span className="material-symbols-outlined" aria-hidden>{copied ? "check" : "content_copy"}</span>
        </button>
        <button type="button" className="icon-button" title={t("close")} aria-label={t("close")} onClick={close}>
          <span className="material-symbols-outlined" aria-hidden>close</span>
        </button>
      </div>
      <div className="calculator-screen">
        <p>{done ? grouped(sum) + " =" : grouped(entry) || "0"}</p>
        <output aria-live="polite">{failed ? t("noAnswer") : grouped(plain(answer))}</output>
      </div>
      <div className="calculator-keys">
        {keys.map((key) => (
          <button
            type="button"
            key={key}
            aria-label={names[key]}
            className={key === "=" ? "equals" : /[\d.]/.test(key) ? "" : "operation"}
            onClick={() => { vibrateShort(); pressKey(key); }}
          >
            {key}
          </button>
        ))}
      </div>
    </section>
  );
}
