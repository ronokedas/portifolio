import { readFile } from "node:fs/promises";
import { expect } from "@playwright/test";
import { test } from "./demo";

test("loja • carrinho, Pix com clique duplo, baixa única, permissões e entrega", async ({
  demo,
  page,
}) => {
  await demo.login("loja");
  await expect(demo.button("Adicionar Rio de Dentro")).toBeDisabled();
  await demo.click("Utensílios");
  await demo.field("Buscar").fill("Lago");
  await expect(page.getByRole("article")).toHaveCount(1);
  await demo.module("Carrinho");
  await demo.click("Aumentar Serra do Sol");
  await expect(page.getByText("R$ 112,80")).toBeVisible();
  await demo.click("Remover Caneca Duna");
  await expect(demo.button("Aumentar Caneca Duna")).toHaveCount(0);
  await demo.click("Restaurar carrinho");
  await demo.click("Confirmar restauração");
  await expect(page.getByText("R$ 73,90")).toBeVisible();
  await demo.click("Finalizar pedido");
  await expect(page.getByText("Pix fictício — não pagável")).toBeVisible();
  await expect
    .poll(() =>
      page
        .locator("canvas")
        .evaluate(
          (canvas) =>
            (canvas as HTMLCanvasElement)
              .getContext("2d")
              ?.getImageData(0, 0, 1, 1).data[3],
        ),
    )
    .toBe(255);
  await demo.qr("loja", /QR da página de simulação do Pix/);
  await demo.button("Confirmar Pix simulado").dblclick();
  const order = page.getByRole("article").filter({ hasText: "Pedido #327" });
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(order).toContainText("R$ 73,90");
  await expect(order.locator('[aria-current="step"]')).toContainText("Pago");
  await demo.evidence("loja-pedido");
  await demo.click("Ver como lojista");
  await expect(demo.button("1 aviso simulado")).toBeVisible();
  await expect(order).toContainText("Estoque atual · 7 un.");
  await expect(order).toContainText("Estoque atual · 8 un.");
  await demo.module("Painel");
  await expect(demo.metric("Pedidos válidos")).toHaveText("8");
  await expect(page.getByText("Novo pedido #327 · Pix simulado")).toHaveCount(
    1,
  );
  await demo.module("Pedidos");
  await demo.field("Buscar").fill("327");
  await demo.click("Separar pedido");
  await demo.click("Enviar pedido");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Ação restrita",
  );
  await demo.click("Trocar para Expedição");
  await demo.field("Buscar").fill("327");
  await demo.click("Enviar pedido");
  await demo.click("Marcar como entregue");
  await demo.role("Comprador");
  await demo.module("Meus pedidos");
  await expect(order.locator('[aria-current="step"]')).toContainText(
    "Entregue",
  );
  await expect(demo.button("Cancelar pedido")).toHaveCount(0);
  await demo.reset();
  await expect(page.getByText("R$ 73,90")).toBeVisible();
  await demo.evidence("loja-restaurada");
});

test("loja • cancelar o pedido repõe cada unidade uma única vez", async ({
  demo,
  page,
}) => {
  await demo.login("loja");
  await demo.module("Carrinho");
  await demo.click("Finalizar pedido");
  await demo.click("Confirmar Pix simulado");
  await demo.click("Cancelar pedido");
  await demo.click("Confirmar cancelamento");
  await expect(demo.button("Cancelar pedido")).toHaveCount(0);
  await expect(
    page.getByText("Pedido cancelado · estoque reposto", { exact: true }),
  ).toBeVisible();
  await demo.click("Ver como lojista");
  await demo.module("Estoque");
  await expect(
    page.getByRole("article").filter({ hasText: "Serra do Sol" }).first(),
  ).toContainText("8 un.");
  await expect(
    page.getByRole("article").filter({ hasText: "Caneca Duna" }),
  ).toContainText("9 un.");
});

test("gestao • venda a prazo, autorização, baixa única, reposição e CSV filtrado", async ({
  demo,
  page,
}) => {
  await demo.login("gestao");
  const balance = page
    .getByText("Saldo em caixa", { exact: true })
    .locator("..")
    .locator("strong");
  const initial = await balance.innerText();
  const stock = page.getByText("6 em estoque", { exact: true });
  await expect(stock).toBeVisible();
  const quantity = demo.field("Quantidade");
  await quantity.fill("7");
  await demo.click("Confirmar venda");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Estoque insuficiente",
  );
  await expect(stock).toBeVisible();
  await demo.role("Vendedor");
  await expect(quantity).toHaveValue("2");
  await demo.click("Confirmar venda");
  const sale = page.getByRole("status").filter({ hasText: "Venda #219" });
  await expect(sale).toContainText("6 → 4 un.");
  await expect(sale).toContainText("Estoque no mínimo");
  await expect(sale).toContainText("Conta a receber");
  await expect(sale).toContainText("R$ 100,00");
  await demo.evidence("gestao-venda");
  await demo.click("Ver no financeiro");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Acesso restrito",
  );
  await demo.click("Trocar para Financeiro");
  await expect(demo.metric("Caixa")).toHaveText(initial);
  await demo.field("Buscar").fill("219");
  await expect(demo.metric("A receber")).toHaveText("R$ 100,00");
  await expect(demo.metric("Caixa")).toHaveText("R$ 0,00");
  await demo.click("Dar baixa");
  await demo.click("Confirmar baixa");
  await expect(demo.button("Dar baixa")).toHaveCount(0);
  await expect(demo.metric("A receber")).toHaveText("R$ 0,00");
  await expect(demo.metric("Caixa")).toHaveText("R$ 100,00");
  await demo.module("Relatórios");
  await demo.field("Buscar").fill("219");
  await demo.field("Situação").selectOption("Quitada");
  await expect(page.getByRole("article")).toHaveCount(1);
  const file = page.waitForEvent("download");
  await demo.click("Baixar CSV");
  const csv = await readFile(await (await file).path(), "utf8");
  const rows = csv.trim().split(/\r?\n/);
  expect(rows).toHaveLength(9);
  expect(rows[1]).toMatch(/^"219";"Venda";.+;"Quitada";"100,00"$/);
  expect(rows.at(-1)).toMatch(/^"Caixa";.+;"100,00"$/);

  await demo.role("Administrador");
  await demo.module("Compras");
  await demo.click("Registrar compra");
  const purchase = page.getByRole("status").filter({ hasText: "Compra #220" });
  await expect(purchase).toContainText("4 → 10 un.");
  await expect(purchase).toContainText("Conta a pagar");
  await expect(purchase).toContainText("R$ 168,00");
  await demo.click("Ver no financeiro");
  await demo.field("Buscar").fill("220");
  await expect(demo.metric("A pagar")).toHaveText("R$ 168,00");
  await demo.reset();
  await expect(stock).toBeVisible();
  await expect(balance).toHaveText(initial);
  await demo.evidence("gestao-restaurada");
});

for (const slug of ["gestao", "loja"] as const) {
  const customer = slug === "gestao";
  test(`${slug} • cadastro, busca, edição e exclusão de ${customer ? "cliente" : "produto"} no celular`, async ({
    demo,
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await demo.login(slug);
    if (!customer) await demo.role("Lojista");
    await demo.module(customer ? "Clientes" : "Estoque");
    await demo.click(customer ? "Novo cliente" : "Novo produto");
    await demo.field("Nome").fill("Café Estrela");
    if (!customer) {
      await demo.field("Descrição").fill("Exemplo de estoque");
      await demo.field("Preço (R$)").fill("42,30");
    }
    await demo.fit();
    await demo.click("Salvar");
    const search = demo.field("Buscar");
    await search.fill("Café Estrela");
    await expect(page.getByText("Café Estrela", { exact: true })).toBeVisible();
    await demo.click("Editar");
    await demo.field("Nome").fill("Café Estrela Azul");
    await demo.click("Salvar");
    await search.fill("cafe estrela azul");
    await expect(
      page.getByText("Café Estrela Azul", { exact: true }),
    ).toBeVisible();
    await demo.click("Excluir");
    await demo.click("Voltar");
    await expect(demo.button("Editar")).toBeVisible();
    await demo.click("Excluir");
    await demo.click("Confirmar exclusão");
    await search.fill("cafe estrela");
    await expect(page.getByText(/Nenhum resultado/)).toBeVisible();
    await demo.reset();
  });
}
