// Calculator rules. The entry is plain text such as "3×45+10%".
const MAX = 1e15;
const operator = /[+−×÷]$/;

/** The answer, or undefined when there is none (division by zero, too large). */
export function evaluate(entry: string): number | undefined {
  const text = entry.replace(/[+−×÷]+$/, "");
  if (!text) return 0;
  let total = 0;
  // Split into terms that are added or subtracted. × and ÷ work inside a term.
  const terms = text.match(/[+−]?(?:[\d.]+%?)(?:[×÷][\d.]+%?)*/g) ?? [];
  terms.forEach((term, index) => {
    const sign = term[0] === "−" ? -1 : 1;
    const parts = term.replace(/^[+−]/, "").match(/[×÷]?[\d.]+%?/g) ?? [];
    let value = 1;
    for (const part of parts) {
      let number = Number(part.replace(/[×÷%]/g, ""));
      if (part.endsWith("%")) number /= 100;
      value = part[0] === "÷" ? value / number : value * number;
    }
    // "200+10%" adds ten percent of 200, as pocket calculators do.
    if (index > 0 && parts.length === 1 && term.endsWith("%")) value *= total;
    total += sign * value;
  });
  return Number.isFinite(total) && Math.abs(total) < MAX ? total : undefined;
}

/** Plain digits, without rounding noise such as 0.30000000000000004. */
export function plain(value: number) {
  const digits = Math.abs(value).toFixed(8).replace(/\.?0+$/, "");
  return (value < 0 && digits !== "0" ? "−" : "") + digits;
}

/** Adds thousands separators to every number in an entry. */
export const grouped = (entry: string) =>
  entry.replace(/\d+(\.\d*)?/g, (number) => {
    const [whole, decimals] = number.split(".");
    return whole.replace(/\B(?=(\d{3})+$)/g, ",") + (decimals === undefined ? "" : "." + decimals);
  });

/** The entry after a key. `done` means the entry is a finished answer. */
export function press(entry: string, key: string, done = false): string {
  if (key === "C") return "";
  if (key === "⌫") return done ? "" : entry.slice(0, -1);
  if (/[+−×÷]/.test(key)) {
    if (!entry || entry === "−") return key === "−" ? "−" : "";
    return entry.replace(operator, "") + key;
  }
  if (key === "%") return /\d\.?$/.test(entry) ? entry + "%" : entry;
  if (done) entry = "";
  if (entry.endsWith("%") || entry.length >= 60) return entry;
  const current = /[\d.]*$/.exec(entry)![0];
  if (key === ".") return current.includes(".") ? entry : entry + (current ? "." : "0.");
  if (current.replace(".", "").length >= 12) return entry;
  return (current === "0" ? entry.slice(0, -1) : entry) + key;
}
