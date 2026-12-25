export const suggestions: Record<string, [string, string][]> = {
  gestao: [
    ["Estoque", "Quero controlar as entradas e saídas do estoque."],
    ["Vendas", "Preciso registrar as vendas e emitir pedidos."],
    ["Financeiro", "Quero acompanhar as contas a pagar e a receber."],
  ],
  vistoria: [
    [
      "Checklist digital",
      "Quero preencher checklists de vistoria pelo celular.",
    ],
    [
      "Fotos e assinatura",
      "Preciso anexar fotos e coletar a assinatura do cliente.",
    ],
    ["Laudos em PDF", "Quero gerar laudos em PDF automaticamente."],
    ["Certificado com QR Code", "Preciso validar certificados por QR Code."],
  ],
  cobranca: [
    ["Lembretes", "Quero automatizar lembretes de vencimento pelo WhatsApp."],
    [
      "Baixa automática",
      "Preciso cancelar a cobrança assim que o cliente pagar.",
    ],
    [
      "Atendimento",
      "Quero organizar as conversas e o histórico de cada cliente.",
    ],
  ],
  campo: [
    ["Agenda", "Quero distribuir visitas entre os técnicos da equipe."],
    [
      "Ordem de serviço",
      "Preciso abrir e concluir ordens de serviço pelo celular.",
    ],
    ["Comprovante", "Quero enviar o comprovante da visita ao cliente."],
  ],
  loja: [
    ["Catálogo", "Quero mostrar meus produtos e receber pedidos online."],
    ["Pix", "Preciso confirmar pagamentos por Pix."],
    ["Entregas", "Quero acompanhar os pedidos até a entrega."],
  ],
  automacao: [
    ["WhatsApp", "Quero enviar confirmações e avisos pelo WhatsApp."],
    [
      "Planilhas",
      "Preciso atualizar as planilhas sem digitar os dados duas vezes.",
    ],
    ["Integração", "Quero conectar os sistemas que já utilizo."],
  ],
  ia: [
    ["Atendimento", "Quero responder dúvidas com base no meu catálogo."],
    ["Documentos", "Preciso extrair informações de documentos."],
    ["Triagem", "Quero classificar as solicitações da equipe."],
  ],
  app: [
    [
      "Área do cliente",
      "Quero que meus clientes acompanhem solicitações pelo aplicativo.",
    ],
    [
      "Uso interno",
      "Preciso de um aplicativo para minha equipe registrar tarefas.",
    ],
    [
      "Modo offline",
      "Quero trabalhar mesmo sem internet e sincronizar depois.",
    ],
  ],
  web: [
    ["Portal", "Quero criar um portal com login para meus clientes."],
    ["Painel", "Quero acompanhar os indicadores da empresa em tempo real."],
    ["Agendamento", "Preciso receber agendamentos online."],
  ],
  outro: [
    ["Organizar processos", "Preciso organizar as tarefas da minha equipe."],
    [
      "Substituir planilhas",
      "Quero substituir minhas planilhas por um sistema.",
    ],
    [
      "Avaliar uma ideia",
      "Quero conversar sobre a viabilidade de um novo projeto.",
    ],
  ],
};

const questions: Record<string, string> = {
  gestao: "Onde costuma haver diferença entre vendas, estoque e caixa?",
  vistoria: "Que tipo de vistoria vocês fazem e o que deve constar no laudo?",
  cobranca:
    "Quantas cobranças vocês acompanham por mês e como confirmam os pagamentos?",
  campo: "Como vocês distribuem as visitas e comprovam o serviço realizado?",
  loja: "Como os pedidos chegam e quais são as etapas até a entrega?",
  automacao:
    "Que ação deve iniciar a automação e o que deve acontecer em seguida?",
  ia: "Que decisão ou resposta a IA deve ajudar a preparar?",
  app: "Quem vai usar o aplicativo e qual tarefa precisa fazer pelo celular?",
  web: "Quem vai acessar o sistema e o que cada perfil poderá fazer?",
  outro:
    "Qual seria o primeiro resultado que você gostaria de ver na apresentação?",
};
export function projectQuestion(category: string) {
  return Object.hasOwn(questions, category)
    ? questions[category]
    : questions.outro;
}

// Somente rótulos do catálogo podem sair do painel na confirmação automática.
export function projectTopics(category: string, description: string) {
  if (!Object.hasOwn(suggestions, category)) return [];
  return suggestions[category]
    .filter(([, sentence]) => description.includes(sentence))
    .map(([title]) => title);
}
export function replyDraft(category: string, id?: number) {
  return [
    id
      ? "Quero detalhar o pedido #" + id + "."
      : "Quero detalhar meu pedido de orçamento.",
    "Ramo da empresa: ",
    "Hoje fazemos assim: ",
    projectQuestion(category),
    "Minha resposta: ",
  ].join("\n");
}
