import { chromium } from "@playwright/test";
import { mkdirSync, copyFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const root = "../05-mockups-e-imagens/";
mkdirSync(root, { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><style>
@font-face{font-family:Space;src:url('../02-identidade-visual/cores-e-fontes/space-grotesk.woff2')}
*{box-sizing:border-box}body{margin:0;padding:80px 84px;color:white;background:#08152b url(../01-site/public/ondas.svg) center/cover no-repeat;font:600 28px Space;min-height:100vh}h1{font-size:104px;line-height:1;letter-spacing:-.065em;margin:69px 0 45px}h1 em{color:#53ddff;font-style:normal}aside{position:absolute;top:81px;right:80px;font-size:20px;color:#c8d9ed}img{width:225px}p{color:#d0e2ff}
</style><img src="../02-identidade-visual/logo/horizontal-claro.svg" alt="4D Tech"><aside>www.4dtech.com.br/portifolio</aside><h1>Seu negócio.<br><em>Seu sistema.</em></h1><p>Experimente cinco sistemas por dentro. Sem cadastro.</p></html>`;
writeFileSync(root + "banner.html", html);
await p.goto(pathToFileURL(path.resolve(root, "banner.html")).href);
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: "public/compartilhar.png" });
copyFileSync("public/compartilhar.png", root + "compartilhamento-1200x630.png");
await p.setViewportSize({ width: 1600, height: 720 });
await p.screenshot({ path: root + "banner-1600x720.png" });
await b.close();
