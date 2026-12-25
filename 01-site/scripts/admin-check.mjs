import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
const out = path.resolve("../06-documentacao/privado");
mkdirSync(out, { recursive: true });
const password = randomBytes(30).toString("hex");
const url = "http://127.0.0.1:43871/portifolio";
const child = spawn(process.execPath, ["server.js"], {
  cwd: ".next/standalone",
  windowsHide: true,
  env: {
    ...process.env,
    PORTFOLIO_DB: path.join(out, randomUUID() + ".sqlite"),
    ADMIN_PASSWORD: password,
    HOSTNAME: "127.0.0.1",
    PORT: "43871",
    WHATSAPP_MODE: "off",
    PORTFOLIO_ORIGIN: "http://127.0.0.1:43871",
    TRUST_CADDY: "0",
  },
});
child.stderr.on("data", (s) =>
  console.log(s.toString().replaceAll(password, "[oculto]").slice(0, 460)),
);
await new Promise((resolve, reject) => {
  child.once("exit", () => reject(new Error("Servidor indisponível")));
  child.stdout.on("data", (chunk) => {
    if (chunk.toString().includes("Ready")) resolve();
  });
});
const browser = await chromium.launch();
try {
  const p = await browser.newPage();
  const created = await p.request.post(url + "/api/orcamento", {
    headers: { Origin: new URL(url).origin },
    data: {
      nome: "Teste Local",
      telefone: "11900000009",
      categoria: "campo",
      necessidade: "Exemplo sintético",
      site: "",
      origem: "inicio",
      id: randomUUID(),
      consentimento: true,
      versao: "1",
    },
  });
  if (!created.ok()) throw Error("Falha na preparação dos testes");
  p.on("response", (r) => {
    if (r.url().includes("admin"))
      console.log(r.request().method(), r.status());
  });
  p.on("pageerror", (e) => console.log(e.message.slice(0, 100)));
  await p.goto(url + "/admin");
  await p.waitForTimeout(550);
  await p.getByLabel("Senha").fill(password);
  await p.getByRole("button", { name: "Entrar" }).click();
  await p.waitForTimeout(1700);

  await p.getByRole("button", { name: "Sair" }).waitFor({ timeout: 8000 });
  await p.screenshot({ path: "../06-documentacao/privado/painel.png" });
  p.on("dialog", (dlg) => dlg.accept());
  const download = p.waitForEvent("download", { timeout: 8000 });
  await p
    .getByRole("button", { name: "Exportar CSV" })
    .click({ timeout: 6500 });
  const csv = await download;
  if (await csv.failure()) throw Error("Falha no download");
  const r = await p
    .context()
    .request.post(url + "/api/admin", {
      headers: { Host: "www.4dtech.com.br" },
      data: { acao: "listar" },
    });
  if (r.status() !== 404) throw new Error("escopo de acesso");
  await p.getByRole("button", { name: "Sair" }).click();
  await p.getByLabel("Senha").waitFor({ timeout: 6000 });
  console.log("Login, exportação, isolamento por host e logout OK");
} finally {
  await browser.close();
  child.kill();
}
