import {
  openPayment,
  registerPayment,
  undoPayment,
  type Payment,
} from "./payment";

export const companies = [
  "Studio Horizonte",
  "Café do Porto",
  "Livraria Ipê",
  "Ateliê Rio",
  "Oficina Luar",
  "Bistrô das Ilhas",
  "Ponto das Cores",
  "Ótica Maré",
  "Casa do Caju",
  "Papelaria Pará",
  "Grupo Mirante",
  "Cenário Norte",
  "Armazém do Sol",
  "Malhas Pará",
  "Confeitaria da Praça",
];
export const stages = ["Novo", "Proposta", "Ativo"];
export const prompts = [
  "Quando vence minha mensalidade?",
  "Preciso de ajuda com o meu plano.",
  "Receberam o pagamento?",
];
export const replies = [
  "Vou verificar sua mensalidade agora.",
  "A equipe de suporte vai acompanhar seu pedido.",
  "Você pode consultar o status em Minhas faturas.",
  "Olá! Obrigado por entrar em contato.",
  "Estamos conferindo o recebimento com o financeiro.",
  "Qual plano você gostaria de conhecer?",
];
export type Contact = { id: number; name: string; stage: string };
export type Invoice = Payment & {
  id: number;
  contact: number;
  due: string;
  canceled: boolean;
  next?: number;
};
type Message = { contact: number; author: string; text: string; time: string };
export type Crm = {
  today: string;
  contacts: Contact[];
  invoices: Invoice[];
  messages: Message[];
  bot: number[];
  history: { by: string; time: string; text: string }[];
  nextId: number;
};
export type Action =
  | { type: "contact"; id?: number; name: string; stage: string }
  | { type: "remove"; id: number }
  | {
      type: "bill";
      contact: number;
      amount: number;
      recurring: boolean;
      due: string;
      id?: number;
    }
  | { type: "pay" | "undo" | "cancel" | "due" | "run"; id: number }
  | { type: "bot"; prompt: number; reply: number }
  | { type: "chat"; contact: number; choice: number; incoming: boolean };

const finance = ["Administrador", "Financeiro"];
const service = ["Administrador", "Atendimento"];
const rights: Record<Action["type"], string[]> = {
  contact: service,
  remove: service,
  bill: finance,
  pay: finance,
  undo: finance,
  cancel: finance,
  due: finance,
  run: finance,
  bot: ["Administrador"],
  chat: [...service, "Cliente"],
};
export function allowed(role: string, type: Action["type"]) {
  return rights[type].includes(role);
}

const zone = { timeZone: "America/Sao_Paulo" };
function dateString(date: Date) {
  return new Intl.DateTimeFormat("sv-SE", zone).format(date);
}
function clock(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    ...zone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
export function displayDate(date: string) {
  return date.split("-").reverse().join("/");
}
export function nextMonth(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const end = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d, end))).toISOString().slice(0, 10);
}
function validDate(value: string) {
  const date = new Date(value);
  return (
    /^[12]\d{3}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}
export function status(bill: Invoice, today: string) {
  if (bill.canceled) return "Cancelada";
  if (bill.paid) return "Paga";
  if (bill.due < today) return "Em atraso";
  if (bill.due === today) return "Vence hoje";
  return "Em aberto";
}
export function totals(invoices: Invoice[]) {
  return invoices.reduce(
    (out, bill) => {
      if (!bill.canceled) {
        out.open += bill.balance;
        if (bill.paid) out.received += bill.amount;
        out.queued += bill.reminders.length;
      }
      return out;
    },
    { open: 0, received: 0, queued: 0 },
  );
}
function invoice(
  id: number,
  contact: number,
  due: string,
  amount: number,
  next?: number,
): Invoice {
  return { ...openPayment(amount), id, contact, due, next, canceled: false };
}
export function example(now = new Date()): Crm {
  const day = (offset = 0) =>
    dateString(new Date(now.getTime() + offset * 86400000));
  const today = day();
  return {
    today,
    nextId: 109,
    contacts: companies
      .slice(0, 8)
      .map((name, i) => ({
        id: i + 1,
        name,
        stage: stages[[2, 2, 2, 2, 1, 1, 0, 0][i]],
      })),
    invoices: [
      invoice(101, 1, today, 48000, 102),
      invoice(102, 1, nextMonth(today), 48000),
      invoice(103, 2, day(2), 32500),
      invoice(104, 3, day(-2), 69000),
      registerPayment(invoice(105, 4, day(-4), 92000)),
      registerPayment(invoice(106, 2, day(-7), 32500)),
      invoice(107, 4, day(7), 92000),
      {
        ...invoice(108, 3, day(-3), 12000),
        balance: 0,
        reminders: [],
        canceled: true,
      },
    ],
    bot: [0, 1, 2],
    messages: [
      {
        contact: 1,
        author: "Cliente",
        text: prompts[0],
        time: clock(new Date(now.getTime() - 120000)),
      },
      {
        contact: 1,
        author: "Atendimento",
        text: replies[0],
        time: clock(new Date(now.getTime() - 60000)),
      },
    ],
    history: [
      {
        by: "Financeiro",
        time: clock(now),
        text: "Lembrete da fatura #101 agendado para as 15h.",
      },
      {
        by: "Atendimento",
        time: clock(new Date(now.getTime() - 60000)),
        text: "Resposta enviada ao Studio Horizonte.",
      },
    ],
  };
}

type Result = { state: Crm; message: string; error: boolean };
export function apply(
  state: Crm,
  role: string,
  action: Action,
  now = new Date(),
): Result {
  const fail = (message: string) => ({ state, message, error: true });
  if (!allowed(role, action.type))
    return fail(
      "Ação reservada ao perfil " + rights[action.type].join(" ou ") + ".",
    );
  const { contacts, invoices, nextId, today } = state;
  const time = clock(now);
  function done(
    changes: Partial<Crm>,
    message: string,
    text = message,
  ): Result {
    const history = [{ by: role, time, text }, ...state.history].slice(0, 100);
    return { state: { ...state, ...changes, history }, message, error: false };
  }
  function messages(...items: Message[]) {
    return [...state.messages, ...items].slice(-200);
  }

  if (action.type === "contact") {
    const { id, name, stage } = action;
    if (!companies.includes(name) || !stages.includes(stage))
      return fail("Escolha uma empresa e uma etapa válidas.");
    if (contacts.some((c) => c.name === name && c.id !== id))
      return fail("Essa empresa já está no funil.");
    if (id !== undefined && !contacts.some((c) => c.id === id))
      return fail("Contato inexistente.");
    const entry = { id: id ?? nextId, name, stage };
    return done(
      {
        contacts:
          id === undefined
            ? [entry, ...contacts]
            : contacts.map((c) => (c.id === id ? entry : c)),
        nextId: id === undefined ? nextId + 1 : nextId,
      },
      name + " · " + stage + ".",
    );
  }
  if (action.type === "remove") {
    const target = contacts.find((c) => c.id === action.id);
    if (!target) return fail("Contato inexistente.");
    if (
      invoices.some((b) => b.contact === action.id) ||
      state.messages.some((m) => m.contact === action.id)
    ) {
      return fail(
        "Há faturas ou mensagens vinculadas. O histórico deste contato precisa ser preservado.",
      );
    }
    return done(
      { contacts: contacts.filter((c) => c.id !== action.id) },
      target.name + " saiu do funil.",
    );
  }
  if (action.type === "bot") {
    const { prompt, reply } = action;
    if (!prompts[prompt] || (reply !== -1 && !replies[reply]))
      return fail("Confira as opções da regra.");
    return done(
      { bot: state.bot.map((r, i) => (i === prompt ? reply : r)) },
      "Regra de atendimento atualizada.",
    );
  }
  if (action.type === "chat") {
    const { contact, choice, incoming } = action;
    const target = contacts.find((c) => c.id === contact);
    if (!target || (role === "Cliente" && (contact !== 1 || !incoming)))
      return fail("Conversa indisponível neste perfil.");
    const text = (incoming ? prompts : replies)[choice];
    if (!text) return fail("Campo de mensagem inválido.");
    const conversation = [
      { contact, text, author: incoming ? "Cliente" : role, time },
    ];
    const reply = state.bot[choice];
    if (incoming && reply >= 0)
      conversation.push({
        contact,
        author: "Assistente",
        text: replies[reply],
        time,
      });
    return done(
      { messages: messages(...conversation) },
      "Mensagem simulada. Nenhum envio externo.",
      "Conversa simulada com " + target.name + ".",
    );
  }
  if (action.type === "bill") {
    const { contact, amount, recurring, due, id } = action;
    if (
      !contacts.some((c) => c.id === contact) ||
      !validDate(due) ||
      !Number.isSafeInteger(amount) ||
      amount < 1 ||
      amount > 99999999
    )
      return fail(
        "Informe empresa, data e um valor entre R$ 0,01 e R$ 999.999,99.",
      );
    if (id !== undefined) {
      const target = invoices.find((b) => b.id === id);
      if (
        !target ||
        target.paid ||
        target.canceled ||
        target.sent ||
        target.contact !== contact
      )
        return fail("Não é possível alterar essa fatura.");
      return done(
        {
          invoices: invoices.map((b) =>
            b.id === id ? { ...b, due, amount, balance: amount } : b,
          ),
        },
        "Fatura #" + id + " atualizada.",
      );
    }
    const additions = [
      invoice(nextId, contact, due, amount, recurring ? nextId + 1 : undefined),
    ];
    if (recurring)
      additions.push(invoice(nextId + 1, contact, nextMonth(due), amount));
    return done(
      {
        invoices: [...additions, ...invoices],
        nextId: nextId + additions.length,
      },
      recurring
        ? "Fatura e próxima mensalidade programadas."
        : "Fatura cadastrada.",
    );
  }

  const bill = invoices.find((b) => b.id === action.id);
  if (!bill || bill.canceled) return fail("Fatura indisponível ou cancelada.");
  function update(next: Invoice, message: string, notes: Partial<Crm> = {}) {
    return done(
      {
        invoices: invoices.map((b) => (b.id === next.id ? next : b)),
        ...notes,
      },
      message,
      "#" + next.id + " · " + message,
    );
  }
  if (action.type === "undo") {
    if (!bill.paid) return fail("Esta fatura ainda está em aberto.");
    return update(
      undoPayment(bill),
      bill.sent
        ? "Baixa desfeita. Aviso já processado."
        : "Baixa desfeita. Lembrete de volta à fila.",
    );
  }
  if (bill.paid) {
    if (action.type === "run")
      return done(
        {},
        "Fatura paga. Nenhum aviso gerado.",
        "#" + bill.id + " · Regra executada sem cobrança. Motivo: pago.",
      );
    return fail("Fatura já paga. Desfaça a baixa antes de alterar.");
  }
  switch (action.type) {
    case "pay":
      return update(
        registerPayment(bill),
        "Pagamento registrado. Saldo e agenda atualizados.",
      );
    case "cancel":
      return update(
        { ...bill, canceled: true, reminders: [], balance: 0 },
        "Fatura cancelada. Outros períodos preservados.",
      );
    case "due":
      if (bill.sent) return fail("O lembrete deste período já foi processado.");
      return update(
        { ...bill, due: today, reminders: ["15h"] },
        "Vencimento simulado para hoje. Aviso previsto às 15h.",
      );
    case "run":
      if (bill.sent) return fail("Lembrete já processado. Nenhuma duplicação.");
      if (bill.due > today)
        return fail("Período futuro. O lembrete continua agendado.");
      return update(
        { ...bill, sent: true, reminders: [] },
        "Lembrete simulado na conversa. Nenhum envio externo.",
        {
          messages: messages({
            contact: bill.contact,
            author: "Assistente",
            time: "15:00",
            text:
              "Lembrete da fatura #" +
              bill.id +
              ", com vencimento em " +
              displayDate(bill.due) +
              ".",
          }),
        },
      );
  }
}
