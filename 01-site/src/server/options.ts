export const demos = {
  gestao: "Gestão",
  vistoria: "Vistoria",
  cobranca: "Cobrança",
  campo: "Serviço em campo",
  loja: "Loja",
};
export const categorias = {
  ...demos,
  automacao: "Automação",
  ia: "IA",
  web: "Sistema web",
  app: "Aplicativo",
  outro: "Outro",
};
export const origens = {
  inicio: "Início",
  demo: "Demonstração",
  orcamento: "Orçamento",
  rodape: "Rodapé",
  qr: "QR Code",
  privacidade: "Privacidade",
  teste: "Teste",
  desconhecida: "Desconhecida",
};
export const etapas = {
  novo: "Novo",
  contato: "Conversa recebida",
  qualificado: "Qualificado",
  encerrado: "Encerrado",
  revogado: "Bloqueado",
};
export const eventos = {
  visita: "Visitas",
  demo: "Entradas em demos",
  tarefa: "Tarefas concluídas",
  conversa: "Cliques para conversar",
  teste: "Testes aceitos",
  orcamento: "Orçamentos",
  recebido: "Conversas recebidas",
  qualificado: "Qualificados",
};
export const estados = {
  reservado: "Reservado",
  enviando: "A confirmar",
  enviado: "Envio confirmado",
  aceito: "Aceito, sem recibo",
  desligado: "Automação desligada",
  bloqueado: "Bloqueado",
  desconhecido: "Resultado incerto",
  falhou: "Falha",
  limite: "Limite atingido",
  repetido: "Aviso recente",
  simulado: "Simulado",
  conciliado: "Conferido",
};
export function label(labels: Record<string, string>, code: string) {
  return Object.hasOwn(labels, code) ? labels[code] : "—";
}
