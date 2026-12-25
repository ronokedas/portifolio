import { chromium } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";
const browser = await chromium.launch();
const original = process.argv[2] || "http://127.0.0.1:3210/portifolio";
const live = original.startsWith("https:");
const path =
  "../06-documentacao/evidencias/" + (live ? "publico" : "local") + "/";
mkdirSync(path, { recursive: true });
const results = [];
for (const [width, height] of [
  [360, 800],
  [768, 1024],
  [1366, 768],
  [1920, 1080],
]) {
  const p = await browser.newPage({
    viewport: { width, height },
    reducedMotion: "reduce",
    isMobile: width === 360,
    hasTouch: width <= 768,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url().split("?")[0]]);
  });
  await p.goto(original, { waitUntil: "domcontentloaded", timeout: 35000 });
  await p.locator(".receipt, .instant").first().waitFor({ state: "attached" });
  if (live) await p.locator(".instant").waitFor({ state: "visible" });
  await p.evaluate(async () => {
    await document.fonts.ready;
    for (const i of document.images) {
      i.loading = "eager";
      await i.decode();
    }
  });
  await p.screenshot({ path: path + "inicio-" + width + ".png" });
  const data = await p.evaluate(() => ({
    overflow: document.body.scrollWidth > innerWidth,
    title: document.title,
    links: document.querySelectorAll("a").length,
    invalid: Array.from(document.querySelectorAll('a[href^="#"]'))
      .filter((a) => !document.getElementById(a.hash.slice(1)))
      .map((a) => a.hash),
    hidden: Array.from(document.querySelectorAll("h1,h2,h3,p,a,button,summary"))
      .filter((a) => a.getBoundingClientRect().right > innerWidth + 1)
      .map((a) => a.innerText),
  }));
  const toggle = p.getByRole("button", {
    name: "Simular cobrança",
    exact: true,
  });
  if (await toggle.isVisible()) await toggle.click();
  await p
    .getByRole("button", { name: "Registrar pagamento", exact: true })
    .click();
  await p.getByText("Lembrete cancelado").waitFor();
  // Capturas isoladas das seções sem repetir as barras fixas da tela completa.
  const sectionStyle =
    ".portfolio .nav,.portfolio .skip,.portfolio .float{visibility:hidden!important}";
  await p.locator(".scene").screenshot({
    style: sectionStyle,
    path: path + "pagamento-" + width + ".png",
  });
  await p
    .getByRole("button", { name: "Desfazer pagamento", exact: true })
    .click();
  await p.locator("#demos").screenshot({
    style: sectionStyle,
    path: path + "sistemas-" + width + ".png",
  });
  await p.locator("#orcamento").screenshot({
    style: sectionStyle,
    path: path + "orcamento-" + width + ".png",
  });
  for (const e of await p.locator("summary").all()) {
    await e.click();
    await e.click();
  }
  if (width === 1366) {
    if (await toggle.isVisible())
      await p.getByRole("button", { name: "Teste real", exact: true }).click();
    await p.evaluate(() => {
      for (const x of document.querySelectorAll("details")) x.open = true;
    });
    const copy = await p.locator("body").innerText();
    writeFileSync(
      "../06-documentacao/textos-do-site.md",
      "# Textos da página pública\n\n" +
        copy
          .trim()
          .split("\n")
          .map((t) => t.trim())
          .filter(Boolean)
          .join("\n\n") +
        "\n\n## Orçamento e retorno\n\nO que você quer resolver?\n\nNão inclua dados de clientes ou informações sigilosas.\n\nNome · Seu WhatsApp com DDD\n\nEste número é meu. Autorizo a 4D Tech a enviar uma confirmação com perguntas pelo WhatsApp e a falar comigo sobre este orçamento.\n\nPedido registrado. Responder ao Rosano.\n",
    );
  }
  const result = { width, height, errors, ...data };
  results.push(result);
  console.log(result);
  if (
    data.overflow ||
    data.hidden.length ||
    data.invalid.length ||
    errors.length
  )
    process.exitCode = 1;
  await p.close();
}
writeFileSync(path + "conferencia.json", JSON.stringify(results, null, 2));
await browser.close();
