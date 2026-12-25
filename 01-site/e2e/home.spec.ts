import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
test.beforeEach(async ({ page, baseURL }) => {
  if (
    !baseURL ||
    !["127.0.0.1", "localhost"].includes(new URL(baseURL).hostname)
  )
    throw new Error("Testes de escrita exclusivos ao ambiente local.");
  await page.goto(baseURL);
  await page.waitForLoadState("domcontentloaded");
});
test("Simular e desfazer sem contato, FAQ e orçamento", async ({
  page,
  baseURL,
}) => {
  await page.getByRole("button", { name: "Registrar pagamento" }).click();
  await expect(page.getByText("Lembrete cancelado")).toBeVisible();
  await expect(page.locator(".balance")).toHaveText("R$ 0,00");
  await page.getByRole("button", { name: "Desfazer pagamento" }).click();
  await expect(page.locator(".balance")).toHaveText("R$ 480,00");
  await page.locator("summary").first().click();
  await expect(page.locator("details").first().locator("p")).toBeVisible();
  await page.goto(baseURL + "?demo=campo#orcamento");
  const form = page.locator("#orcamento form");
  await expect(form.locator('input[value="campo"]')).toBeChecked();
  await form.getByText("Continuar").click();
  await form.locator("textarea").fill("Quero registrar as visitas de teste.");
  await form.getByText("Voltar").click();
  await form.getByText("Continuar").click();
  await expect(form.locator("textarea")).toHaveValue(
    "Quero registrar as visitas de teste.",
  );
  await form.getByText("Continuar").click();
  await form.locator('[name="nome"]').fill("Exemplo Local");
  const number = "1190000" + Math.floor(1000 + Math.random() * 9000);
  await form.locator('[name="telefone"]').fill(number);
  await form.getByText("Pedir orçamento").click();
  await expect(form).toBeVisible();
  await form.locator('[name="ok"]').check();
  await form.getByText("Pedir orçamento").click();
  await expect(
    page.getByText("Pedido registrado", { exact: true }),
  ).toBeVisible();
  const link = page.getByText("Responder ao Rosano");
  await expect(link).toHaveAttribute("href", /^https:\/\/wa.me\/5591989340275/);
  const draft = decodeURIComponent((await link.getAttribute("href"))!);
  expect(draft).not.toContain(number);
  expect(draft).toMatch(/pedido #\d+/);
  expect(draft).toContain("distribuem as visitas");
});
test("cobrança parcial, lembrete e recibo em três exemplos sem envio real", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 900 });
  const sends: string[] = [];
  page.on("request", (request) => {
    if (
      request.method() === "POST" &&
      /\/(teste-whatsapp|orcamento)$/.test(request.url())
    )
      sends.push(request.url());
  });
  await expect(page.locator(".trial")).toContainText("60 dias");
  const scene = page.locator(".scene");
  const action = (name: string) =>
    scene.getByRole("button", { name, exact: true }).click();
  await action("Receber 50%");
  await expect(scene.locator(".balance")).toHaveText("R$ 240,00");
  await expect(scene.locator(".bubble")).toContainText("saldo de R$ 240,00");
  await action("Avançar para as 15h");
  await expect(scene).toContainText("Lembrete simulado");
  await action("Quitar saldo");
  await expect(scene).toContainText("As duas baixas");
  await expect(scene.locator(".bubble")).toContainText("quitada");
  await action("Desfazer pagamento");
  await expect(scene.locator(".balance")).toHaveText("R$ 240,00");
  await action("Em atraso");
  await expect(scene.locator(".bubble")).toContainText("venceu há 3 dias");
  await action("Avançar para as 15h");
  await action("Receber 50%");
  await expect(scene.locator(".balance")).toHaveText("R$ 625,00");
  await expect(scene.locator(".bubble")).toContainText("1.250,00");
  await action("Parcelada");
  await expect(scene).toContainText("Parcela 2 de 4");
  await action("Registrar pagamento");
  await expect(scene).toContainText("Lembrete cancelado");
  await action("Reiniciar");
  await expect(scene.locator(".balance")).toHaveText("R$ 320,00");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  expect(sends).toEqual([]);
});
test("atalhos de vistoria, edição e confirmação no número informado", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  let sent = 0;
  await page.route("**/api/teste-whatsapp", (route) =>
    route.fulfill({ json: { ativo: true } }),
  );
  await page.route("**/api/orcamento", (route) => {
    const body = route.request().postDataJSON();
    expect(body).toMatchObject({
      consentimento: true,
      versao: "2",
      categoria: "vistoria",
      telefone: "(91) 90000-0000",
    });
    expect(body.necessidade).toContain("laudos em PDF");
    sent++;
    return route.fulfill({
      json: {
        ok: true,
        mensagem:
          "Enviamos uma confirmação automática para o WhatsApp informado.",
      },
    });
  });
  await page.goto(baseURL + "?demo=vistoria#orcamento");
  await expect(page.getByText("Receba um teste no seu WhatsApp")).toBeVisible();
  await expect(page.locator(".proof")).not.toContainText("3 avaliações");
  await expect(page.locator(".partial-star")).toHaveCount(2);
  const form = page.locator("#orcamento form");
  await expect(form.locator('input[value="vistoria"]')).toBeChecked();
  await form.getByText("Continuar").click();
  await form.getByText("Laudos em PDF").click();
  await form.getByText("Fotos e assinatura").click();
  await expect(form.locator("textarea")).toHaveValue(/anexar fotos/);
  await form.getByText("Fotos e assinatura").click();
  await expect(form.locator("textarea")).not.toHaveValue(/anexar fotos/);
  await form.getByText("Continuar").click();
  await form.locator('[name="nome"]').fill("Exemplo Local");
  await form.locator('[name="telefone"]').fill("91900000000");
  await form.getByText("Pedir orçamento").click();
  expect(sent).toBe(0);
  await form.locator('[name="ok"]').check();
  await form.getByText("Pedir orçamento").click();
  await expect(page.locator("#orcamento .thanks")).toContainText(
    "confirmação automática",
  );
  expect(sent).toBe(1);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
});
test("Rotas privadas, origem e conteúdo recusado", async ({
  page,
  baseURL,
}) => {
  const request = page.request;
  const data = {
    id: randomUUID(),
    site: "",
    versao: "1",
    nome: "Exemplo",
    telefone: "11900000002",
    origem: "inicio",
    consentimento: false,
    necessidade: "Exemplo",
    categoria: "gestao",
  };
  const endpoint = baseURL + "/api/orcamento";
  expect(
    (
      await request.post(endpoint, {
        headers: { Origin: "https://example.org" },
        data,
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post(endpoint, {
        headers: { Origin: new URL(baseURL!).origin },
        data,
      })
    ).status(),
  ).toBe(400);
  for (const path of ["/api/admin", "/admin"])
    expect([404, 405]).toContain((await request.get(baseURL + path)).status());
  for (const path of [
    "/privacidade",
    "/termos",
    "/sitemap.xml",
    "/api/saude",
    "/api/teste-whatsapp",
  ])
    expect((await request.get(baseURL + path)).status()).toBe(200);
});
test("Menu acessível e preferência de saída", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByLabel("Abrir menu").click();
  await expect(page.locator("nav")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("nav")).not.toBeVisible();
  await page.goto(baseURL + "/privacidade");
  await page.getByLabel("Meu WhatsApp com DDD").fill("11900000003");
  await page.getByRole("button", { name: /Não receber/ }).click();
  await expect(page.getByRole("status")).toContainText("Bloqueio registrado");
});
