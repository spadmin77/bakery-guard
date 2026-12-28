import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
try {
  const page = await browser.newPage();
  for (const key of [180, 192, 512, "maskable"]) {
    const size = Number(key) || 512;
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      "<style>body{margin:0;display:grid;place-items:center;height:100vh;background:" +
        (key === "maskable" ? "#193f34" : "transparent") +
        "}svg{width:" +
        (key === "maskable" ? 80 : 100) +
        "%}</style>" +
        readFileSync("public/bakery.svg", "utf8"),
    );
    await page.screenshot({
      path: "public/icon-" + key + ".png",
      omitBackground: true,
    });
  }
} finally {
  await browser.close();
}
