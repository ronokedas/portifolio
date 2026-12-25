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
  const link = page.getByText("Continuar no WhatsApp");
  await expect(link).toHaveAttribute("href", /^https:\/\/wa.me\/5591989340275/);
  expect(await link.getAttribute("href")).not.toContain(number);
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
