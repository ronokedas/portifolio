export type DemoInfo = {
  title: string;
  name: string;
  summary: string;
  roles: string[];
  task: string;
  effect: string;
  subject: string;
};
export const catalog = {
  cobranca: {
    name: "CRM e cobrança",
    title: "Atendimento, CRM e Cobrança",
    summary:
      "Acompanhe cada conversa, da primeira proposta à mensalidade recebida.",
    roles: ["Administrador", "Financeiro", "Atendimento", "Cliente"],
    task: "Registre o pagamento de R$ 480.",
    effect: "O saldo cai e o lembrete das 15h sai da fila.",
    subject: "Quero automatizar minhas cobranças.",
  },
  gestao: {
    name: "Gestão completa",
    title: "ERP 4D Gestão Completa",
    summary: "Conecte balcão, compras e financeiro na mesma operação.",
    roles: ["Administrador", "Vendedor", "Estoque", "Financeiro"],
    task: "Venda duas unidades a prazo no PDV.",
    effect:
      "Veja o estoque chegar ao mínimo e a conta de R$ 100 aparecer no financeiro.",
    subject: "Quero integrar vendas, estoque e financeiro.",
  },
  vistoria: {
    name: "Vistorias",
    title: "Vistoria, Certificação e Documentos",
    summary:
      "Do aceite da proposta ao certificado, confira a participação de cada pessoa.",
    roles: ["Administrador", "Técnico", "Financeiro", "Cliente"],
    task: "Conclua o checklist e aprove o laudo.",
    effect:
      "O cliente consulta o certificado por QR e a equipe confere a aprovação.",
    subject: "Quero organizar minhas vistorias e certificados.",
  },
  campo: {
    name: "Ordens de serviço",
    title: "Agendamento e Ordens de Serviço",
    summary:
      "Organize a agenda da equipe e deixe o cliente acompanhar cada visita.",
    roles: ["Gestor", "Atendente", "Técnico", "Cliente"],
    task: "Conclua a visita com a foto de exemplo e a assinatura de treino.",
    effect: "A agenda do técnico fica livre e o cliente vê a conclusão.",
    subject: "Quero organizar minha equipe em campo.",
  },
  loja: {
    name: "Loja e pedidos",
    title: "Loja, pedidos e Pix",
    summary:
      "Experimente a compra e acompanhe a separação do pedido pela loja.",
    roles: ["Comprador", "Lojista", "Expedição", "Administrador"],
    task: "Faça uma compra e confirme o Pix fictício.",
    effect: "Troque para o perfil Lojista para conferir o pedido e o estoque.",
    subject: "Quero integrar minha loja e meus pedidos.",
  },
} satisfies Record<string, DemoInfo>;
export type Slug = keyof typeof catalog;
