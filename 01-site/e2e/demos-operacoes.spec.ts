import { expect } from "@playwright/test";
import { type Demo, test } from "./demo";

test("campo • foto, assinatura de treino por teclado e liberação do técnico", async ({
  demo,
  page,
}) => {
  await demo.login("campo");
  const error = page.getByRole("main").getByRole("alert");
  await expect(demo.metric("Em atendimento")).toHaveText("1");
  await demo.click("Concluir visita");
  await expect(error).toContainText(
    "Registre a foto de exemplo e a assinatura de treino.",
  );
  await demo.role("Atendente");
  await demo.click("Concluir visita");
  await expect(error).toContainText("Mude para Gestor ou Técnico");
  await demo.role("Técnico");
  await demo.click("Anexar foto de exemplo");
  await demo.click("Registrar ajuste");
  await demo.button("Usar assinatura de treino").press("Enter");
  await demo.click("Concluir visita");
  await expect(demo.metric("Em atendimento")).toHaveText("0");
  await expect(
    page.getByText(/Nina Luz está livre neste horário/),
  ).toBeVisible();
  await demo.evidence("campo-concluida");
  await demo.click("Ver como Cliente");
  await expect(
    page.getByText(/O atendimento já está no seu histórico/),
  ).toBeVisible();
  await expect(page.locator("ol li strong")).toContainText([
    "Visita iniciada",
    "Foto de exemplo anexada",
    "Diagnóstico registrado",
    "Assinatura de treino registrada",
    "Visita concluída · horário liberado",
  ]);
  await demo.role("Gestor");
  await demo.module("Painel");
  await expect(demo.metric("Concluídas")).toHaveText("2");
  await demo.reset();
  await expect(demo.metric("Em atendimento")).toHaveText("1");
  await demo.evidence("campo-restaurada");
});

test("campo • conflito, criação, filtros, reagendamento e cancelamento pelo celular", async ({
  demo,
  page,
}) => {
  await demo.login("campo");
  await directory(demo, "OS");
  await demo.click("Nova OS");
  const date = demo.field("Data da visita");
  await date.fill((await date.getAttribute("min"))!);
  await demo.field("Horário").selectOption({ label: "09:00" });
  await demo.click("Salvar OS");
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "Conflito de agenda com a OS 241",
  );
  await demo.field("Horário").selectOption({ label: "10:00" });
  await demo.click("Salvar OS");
  await demo.field("Buscar OS").fill("248");
  const order = demo.button(/#248/);
  await expect(order).toContainText("10:00");
  await demo.click("Simular lembrete");
  await expect(demo.button("Simular lembrete")).toHaveCount(0);
  await demo.click("Confirmar visita");
  await expect(order).toContainText("Confirmada");
  await demo.click("Editar / reagendar");
  await demo.field("Horário").selectOption({ label: "12:00" });
  await demo.click("Salvar alterações");
  await expect(order).toContainText("12:00");
  await demo.click("Cancelar OS");
  await demo.click("Confirmar cancelamento");
  await expect(order).toContainText("Cancelada");
  await demo.fit();
});

test("campo • QR identifica o equipamento e abre uma OS em uma sessão independente", async ({
  demo,
  page,
  context,
}) => {
  await demo.login("campo");
  await demo.module("Equipamentos");
  await demo.click("Ver QR DEMO-01");
  await demo.qr("campo", /QR para Abrir chamado/);
  const wait = context.waitForEvent("page", { timeout: 20000 });
  await page.getByRole("link", { name: "Abrir chamado" }).click();
  const ticket = await wait;
  await expect(
    ticket.getByRole("heading", { name: "Split 18 mil BTU" }),
  ).toBeVisible();
  await ticket.getByRole("link", { name: "Abrir nova OS local" }).click();
  await ticket.getByRole("button", { name: "Entrar" }).click();
  const modal = ticket.getByRole("dialog");
  await expect(
    modal.getByRole("combobox", { name: "Equipamento" }),
  ).toHaveValue("1");
  await modal.getByRole("button", { name: "Salvar OS" }).click();
  await expect(ticket.getByRole("button", { name: /#248/ })).toBeVisible();
  await ticket.close();
  await page.keyboard.press("Escape");
  await demo.module("Ordens de serviço");
  await demo.field("Buscar OS").fill("248");
  await expect(page.getByText(/Nenhum resultado/)).toBeVisible();
});

async function directory(demo: Demo, name: string) {
  await demo.page.setViewportSize({ width: 360, height: 800 });
  const search = demo.field("Buscar " + name);
  await demo.click("Próxima página");
  await expect(demo.button("Próxima página")).toBeDisabled();
  await demo.click("Página anterior");
  await demo.field("Ordenar").selectOption({ label: "Mais recentes" });
  await search.fill("sem-resultados");
  await expect(
    demo.page.getByText("Nenhum resultado. Revise os filtros."),
  ).toBeVisible();
  await search.clear();
  await demo.fit();
}

test("vistoria • da pendência ao pagamento e à entrega do certificado", async ({
  demo,
  page,
}) => {
  await demo.login("vistoria");
  const error = page.getByRole("main").getByRole("alert");
  const issue = "Aprovar e emitir certificado";
  await demo.click(issue);
  await expect(error).toContainText("Emissão bloqueada");
  await expect(demo.metric("Laudos aprovados")).toHaveText("0");
  await demo.role("Técnico");
  await demo.field("Teste de funcionamento").check();
  await demo.click("Anexar foto de exemplo");
  await demo.click(issue);
  await expect(error).toContainText("Mude para o perfil Administrador");
  await demo.click("Trocar para Administrador");
  await demo.click(issue);
  await expect(demo.metric("Laudos aprovados")).toHaveText("1");
  await expect(page.getByText("Demonstração sem validade")).toBeVisible();
  await demo.qr("vistoria", /QR para Consultar certificado/);
  await expect(
    page.getByRole("link", { name: "Consultar certificado" }),
  ).toHaveAttribute("href", "/portifolio/validar/DEMO-01");
  await demo.evidence("vistoria-aprovada");

  await demo.click("Registrar pagamento");
  await expect(error).toContainText("Mude para o perfil Financeiro");
  await demo.click("Trocar para Financeiro");
  await expect(demo.metric("A receber")).toHaveText("R$ 480,00");
  await demo.click("Registrar pagamento");
  await expect(demo.metric("Recebido")).toHaveText("R$ 480,00");
  await expect(demo.metric("A receber")).toHaveText("R$ 0,00");
  await demo.click("Trocar para Administrador");
  await demo.click("Entregar certificado");
  await demo.role("Cliente");
  await demo.module("Certificados");
  await expect(demo.metric("Entregues")).toHaveText("1");
  await expect(page.locator("ol li strong")).toContainText([
    "Teste de funcionamento",
    "Foto de exemplo anexada",
    "Laudo aprovado",
    "Certificado emitido",
    "Cobrança gerada",
    "Pagamento registrado",
    "Certificado entregue ao cliente",
  ]);
  await demo.field("Filtrar histórico por perfil").selectOption("Financeiro");
  await expect(page.locator("ol li strong")).toHaveText([
    "Pagamento registrado",
  ]);
  await demo.reset();
  await expect(demo.metric("Laudos aprovados")).toHaveText("0");
  await expect(demo.field("Teste de funcionamento")).not.toBeChecked();
  await demo.evidence("vistoria-restaurada");
});

test("vistoria • cadastro, filtro, alteração e exclusão de uma proposta no celular", async ({
  demo,
  page,
}) => {
  await demo.login("vistoria");
  await directory(demo, "vistoria");
  await demo.click("Nova proposta");
  await demo
    .field("Cliente de exemplo")
    .selectOption({ label: "Instituto Lagoa" });
  await demo.field("Serviço").selectOption("1");
  await demo.click("Salvar proposta");
  await expect(demo.metric("Vistorias")).toHaveText("8");
  const proposal = demo.button(/#108/);
  await demo.field("Buscar vistoria").fill("108");
  await demo.field("Filtrar por situação").selectOption("Proposta");
  await expect(proposal).toContainText("Instituto Lagoa");
  await demo.click("Editar proposta");
  await demo
    .field("Cliente de exemplo")
    .selectOption({ label: "Clube Pontal" });
  await demo.click("Salvar alterações");
  await expect(proposal).toContainText("Clube Pontal");
  await demo.click("Excluir proposta");
  await page.keyboard.press("Escape");
  await expect(proposal).toBeVisible();
  await demo.click("Excluir proposta");
  await demo.click("Confirmar exclusão");
  await expect(proposal).toHaveCount(0);
  await expect(demo.metric("Vistorias")).toHaveText("7");
  await demo.fit();
});

test("vistoria • aceite do cliente, agendamento e cancelamento com histórico", async ({
  demo,
  page,
}) => {
  await demo.login("vistoria");
  await demo.click(/#102/);
  await demo.click("Trocar para Cliente");
  await demo.click("Aceitar proposta");
  await demo.role("Administrador");
  await demo.click("Abrir OS");
  await demo.click("Agendar visita");
  await demo.click("Salvar agendamento");
  await expect(demo.button(/#102/)).toContainText("Agendada");
  await demo.click("Cancelar vistoria");
  await demo.click("Confirmar cancelamento");
  await expect(demo.button(/#102/)).toContainText("Cancelada");
  await expect(page.locator("ol li strong")).toContainText([
    "Proposta aceita",
    "Ordem de serviço aberta",
    "Visita agendada",
    "Vistoria cancelada",
  ]);
});
