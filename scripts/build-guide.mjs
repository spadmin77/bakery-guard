// Makes docs/Bakery-Guard-User-Guide.pdf from UserGuide.md. Run: npm run build:guide
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const read = (path, encoding) => readFileSync(new URL("../" + path, import.meta.url), encoding);
const inline = (text) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`(.+?)`/g, "<code>$1</code>");

// Covers what the guide uses: headings, paragraphs, lists and tables.
function toHtml(markdown) {
  const html = [];
  for (const block of markdown.replaceAll("\r\n", "\n").split(/\n{2,}/)) {
    // A list may follow its introduction without a blank line.
    const lines = block.trim().split("\n");
    const heading = /^(#{1,3}) (.+)/.exec(lines[0]);
    if (heading) {
      const tag = "h" + heading[1].length;
      html.push(`<${tag}>${inline(heading[2])}</${tag}>`);
    } else if (lines[0].startsWith("|")) {
      const cells = (line) => line.split("|").slice(1, -1).map((cell) => inline(cell.trim()));
      const centered = lines[1].includes(":-");
      html.push(
        `<table class="${centered ? "centered" : ""}"><thead><tr>${cells(lines[0]).map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>` +
          lines.slice(2).map((l) => `<tr>${cells(l).map((c) => `<td>${c}</td>`).join("")}</tr>`).join("") +
          "</tbody></table>",
      );
    } else if (/^(\d+\.|-) /.test(lines[0])) {
      const tag = lines[0].startsWith("-") ? "ul" : "ol";
      const items = [];
      for (const line of lines) {
        const item = /^(?:\d+\.|-) (.+)/.exec(line);
        if (item) items.push(inline(item[1]));
        else items[items.length - 1] += "<br>" + inline(line.trim());
      }
      html.push(`<${tag}>${items.map((i) => `<li>${i}</li>`).join("")}</${tag}>`);
    } else if (lines[0]) html.push(`<p>${lines.map(inline).join("<br>")}</p>`);
  }
  return html.join("\n");
}

const logo = "data:image/svg+xml;base64," + read("public/bakery.svg").toString("base64");
const font = "data:font/woff2;base64," + read("node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2").toString("base64");
const body = toHtml(read("UserGuide.md", "utf8")).replace("<h1>", `<h1><img src="${logo}" alt="">`);
const page = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Bakery Guard | User guide</title><style>
@font-face { font-family: Inter; src: url(${font}); font-weight: 100 900; }
body { margin: 0; color: #16241d; font: 10pt/1.5 Inter, sans-serif; }
h1 { display: flex; align-items: center; gap: 12px; margin: 0 0 18px; font-size: 22pt; }
h1 img { width: 44px; height: 44px; }
h2 { margin: 26px 0 8px; padding-top: 12px; border-top: 2px solid #193f34; color: #193f34; font-size: 15pt; }
h3 { margin: 18px 0 4px; font-size: 11.5pt; }
h2, h3 { break-after: avoid; }
p { margin: 6px 0; orphans: 3; widows: 3; }
ol, ul { margin: 6px 0; padding-left: 20px; }
li { margin: 4px 0; break-inside: avoid; }
li::marker { color: #18604a; font-weight: 700; }
table { width: 100%; margin: 10px 0; border-collapse: collapse; font-size: 9pt; }
th, td { padding: 5px 8px; border: 1px solid #c9d3cd; text-align: left; vertical-align: top; }
th { background: #e2f0e8; }
tr { break-inside: avoid; }
.centered :is(th, td):not(:first-child) { text-align: center; }
</style><body>${body}</body></html>`;

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
try {
  const tab = await browser.newPage();
  await tab.setContent(page);
  await tab.evaluate(() => document.fonts.ready);
  const small = "font:8px sans-serif;color:#5b6b63;width:100%;padding:0 16mm;";
  await tab.pdf({
    path: decodeURIComponent(new URL("../docs/Bakery-Guard-User-Guide.pdf", import.meta.url).pathname.replace(/^\/(?=[A-Za-z]:)/, "")),
    format: "A4",
    margin: { top: "18mm", bottom: "18mm", left: "16mm", right: "16mm" },
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: "<span></span>",
    footerTemplate: `<div style="${small}display:flex;justify-content:space-between"><span>Bakery Guard user guide</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
  });
  console.log("Saved docs/Bakery-Guard-User-Guide.pdf");
} finally {
  await browser.close();
}
