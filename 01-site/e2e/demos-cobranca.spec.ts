import { expect } from "@playwright/test";
import { test } from "./demo";

test("cobranca • baixa de R$ 480, proibição por perfil, regra de cobrança e próxima mensalidade", async ({
  demo,
  page,
}) => {
  await demo.login("cobranca");
  await expect(demo.metric("Em aberto")).toHaveText("R$ 2.895,00");
  await expect(demo.metric("Lembretes na fila")).toHaveText("5");
  await demo.role("Atendimento");
  await demo.click("Registrar pagamento");
  await expect(page.getByRole("dialog")).toContainText("Acesso restrito");
  await demo.click("Trocar para Financeiro");
  await demo.click("Simular vencimento");
  await expect(page.getByText("Lembrete previsto para as 15h")).toBeVisible();
  await demo.click("Registrar pagamento");
  await expect(demo.metric("Em aberto")).toHaveText("R$ 2.415,00");
  await expect(demo.metric("Recebido")).toHaveText("R$ 1.725,00");
  await expect(demo.metric("Lembretes na fila")).toHaveText("4");
  await expect(page.getByText("Motivo: Pago", { exact: true })).toBeVisible();
  await demo.click("Executar regra");
  await expect(
    page.getByText("Fatura paga. Nenhum aviso gerado."),
  ).toBeVisible();
  await expect(page.getByText("Próximo período programado")).toBeVisible();
  await demo.evidence("cobranca-paga");
  await demo.click("Desfazer");
  await expect(demo.metric("Lembretes na fila")).toHaveText("5");
  await expect(demo.metric("Em aberto")).toHaveText("R$ 2.895,00");
  await demo.click("Executar regra");
  await expect(page.getByText("Aviso simulado uma vez")).toBeVisible();
  await demo.click("Executar regra");
  await expect(
    page.getByText("Lembrete já processado. Nenhuma duplicação."),
  ).toBeVisible();
  await demo.role("Atendimento");
  await demo.module("Conversas");
  await expect(
    page.getByText(/Lembrete da fatura #101, com vencimento/),
  ).toHaveCount(1);
  await demo.click("Simular resposta");
  await demo.click("Simular mensagem");
  await demo.reset();
  await expect(demo.metric("Lembretes na fila")).toHaveText("5");
  await demo.evidence("cobranca-restaurada");
});

test("cobranca • cadastrar, mover, editar, buscar e excluir contato no celular", async ({
  demo,
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await demo.login("cobranca");
  await demo.module("Funil de clientes");
  await demo.click("Próxima página");
  await expect(demo.button("Próxima página")).toBeDisabled();
  await demo.click("Página anterior");
  await demo.click("Novo contato");
  await demo.field("Empresa fictícia").selectOption("Casa do Caju");
  await demo.field("Etapa").selectOption("Novo");
  await demo.click("Salvar contato");
  await expect(demo.metric("Novo")).toHaveText("3");
  await demo.field("Buscar").fill("Caju");
  await demo.field("Etapa de Casa do Caju").selectOption("Proposta");
  await expect(demo.metric("Novo")).toHaveText("2");
  await expect(demo.metric("Proposta")).toHaveText("3");
  await demo.click("Editar Casa do Caju");
  await demo.field("Empresa fictícia").selectOption("Papelaria Pará");
  await demo.field("Etapa").selectOption("Ativo");
  await demo.click("Salvar contato");
  await expect(demo.metric("Ativo")).toHaveText("5");
  await expect(page.getByText(/Nenhum resultado/)).toBeVisible();
  await demo.field("Buscar").fill("papelaria para");
  await demo.field("Filtrar").selectOption("Ativo");
  await demo.click("Excluir Papelaria Pará");
  await demo.click("Voltar");
  await expect(demo.button("Editar Papelaria Pará")).toBeVisible();
  await demo.click("Excluir Papelaria Pará");
  await demo.click("Confirmar exclusão");
  await expect(demo.metric("Ativo")).toHaveText("4");
  await expect(page.getByText(/Nenhum resultado/)).toBeVisible();
  await demo.fit();
});
