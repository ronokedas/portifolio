import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch();
for (const width of [360, 1366]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(
    pathToFileURL("../02-identidade-visual/manual-de-marca/index.html").href,
  );
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: "../06-documentacao/evidencias/identidade-" + width + ".png",
    fullPage: true,
  });
}
await browser.close();
