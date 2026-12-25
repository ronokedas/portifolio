import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
const out = "../05-mockups-e-imagens/";
const browser = await chromium.launch();
for (const device of ["notebook", "celular"]) {
  mkdirSync(out + device, { recursive: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1040 },
    deviceScaleFactor: 1,
  });
  for (const slug of ["gestao", "vistoria", "cobranca", "campo", "loja"]) {
    const mobile = device === "celular",
      source = slug + (mobile ? "-mobile" : "") + ".png";
    if (!mobile)
      await sharp(out + "telas/" + source)
        .resize(932)
        .webp({ quality: 90 })
        .toFile("public/" + slug + ".webp");
    const html = `<!doctype html><html lang="pt-BR"><meta charset=utf-8><title>4D Tech · ${slug}</title>
 <style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:radial-gradient(ellipse 68% 69% at 65% 40%,#1e51bf,transparent),#08152b url(../../01-site/public/ondas.svg) center/cover}
 figure{position:relative;box-shadow:0 36px 56px #030e2f70;margin:0;border:4px solid #6e7f97;background:#111725;padding:${mobile ? "10px" : "25px 14px 18px"};border-radius:${mobile ? "52px" : "24px 24px 8px 8px"}}
 img{display:block;width:${mobile ? "390px" : "1100px"};border-radius:${mobile ? "40px" : "5px"}}
 figure:before{position:absolute;left:50%;transform:translateX(-50%);content:"";top:8px;width:7px;height:7px;background:#415379;border-radius:50%}
 figure:after{position:absolute;left:50%;transform:translateX(-50%);content:"";bottom:-31px;width:112%;height:32px;background:linear-gradient(#dbe2eb,#6c7c93);border-radius:3px 3px 40px 40px;display:${mobile ? "none" : "block"}}</style><figure><img src="../telas/${source}" alt="Tela de demonstração"></figure></html>`;
    const name = out + device + "/" + slug;
    writeFileSync(name + ".html", html);
    await page.goto(pathToFileURL(name + ".html").href);
    await page.locator("img").evaluate((el) => el.decode());
    await page.screenshot({ path: name + ".png" });
  }
}
await browser.close();
