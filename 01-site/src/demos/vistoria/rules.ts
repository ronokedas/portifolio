import { dayAt, validDay } from "./time";

export const sites = [
  "Hotel Mirante",
  "Instituto Lagoa",
  "Loja Brisa",
  "Escola Coral",
  "Clube Pontal",
];
export const services = [
  { name: "Climatização", price: 48000 },
  { name: "Quadro elétrico", price: 75000 },
  { name: "Rede hidráulica", price: 64000 },
];
export const tasks = [
  "Identificação do equipamento",
  "Condições de instalação",
  "Teste de funcionamento",
];
export const steps = [
  "Proposta",
  "Aceita",
  "OS aberta",
  "Agendada",
  "Aprovada",
  "Paga",
  "Entregue",
  "Cancelada",
] as const;
type Step = (typeof steps)[number];
export type Audit = { by: string; when: number; text: string };
export type Inspection = {
  id: number;
  site: string;
  service: number;
  stage: Step;
  date: string;
  checks: boolean[];
  photo: boolean;
  code?: string;
  log: Audit[];
};
type VisitData = { site: string; service: number };
export type Action =
  | ({ type: "create" | "edit" } & VisitData)
  | { type: "book"; day: string }
  | { type: "toggle"; index: number }
  | { type: "approve"; code?: string }
  | {
      type:
        "accept" | "open" | "photo" | "pay" | "deliver" | "cancel" | "delete";
    };
const admin = "Administrador",
  field = "Técnico",
  billing = "Financeiro",
  owner = "Cliente";
const permissions: Record<Action["type"], string[]> = {
  create: [admin],
  edit: [admin],
  delete: [admin],
  cancel: [admin],
  accept: [owner],
  open: [admin],
  book: [admin],
  toggle: [field, admin],
  photo: [field, admin],
  approve: [admin],
  pay: [billing],
  deliver: [admin],
};
export function billed(row: Inspection) {
  return ["Aprovada", "Paga", "Entregue"].includes(row.stage);
}
export function visible(row: Inspection, role: string, account = sites[0]) {
  switch (role) {
    case admin:
      return true;
    case field:
      return ["OS aberta", "Agendada", "Aprovada", "Paga", "Entregue"].includes(
        row.stage,
      );
    case billing:
      return billed(row);
    case owner:
      return row.site === account;
    default:
      return false;
  }
}
export const pending = (row: Inspection) =>
  row.checks.filter((v) => !v).length + Number(!row.photo);

export function needRole(action: Action) {
  return permissions[action.type][0];
}

export function validate(
  row: Inspection | undefined,
  role: string,
  action: Action,
  now: number,
  account = sites[0],
) {
  if (!permissions[action.type].includes(role))
    throw new Error(
      "Mude para o perfil " + needRole(action) + " para realizar esta ação.",
    );
  if (action.type === "create" || action.type === "edit") {
    if (
      !sites.includes(action.site) ||
      !Number.isInteger(action.service) ||
      !services[action.service]
    )
      throw new Error("Selecione uma empresa e um serviço da lista.");
    if (action.type === "create") return;
  }
  if (!row || !visible(row, role, account))
    throw new Error("Vistoria indisponível para este perfil.");
  const requireStage = (...stages: Step[]) => {
    if (!stages.includes(row.stage))
      throw new Error("Etapa incompatível. Consulte a linha do tempo.");
  };
  switch (action.type) {
    case "delete":
    case "edit":
    case "accept":
      requireStage("Proposta");
      break;
    case "cancel":
      requireStage("Aceita", "OS aberta", "Agendada");
      break;
    case "open":
      requireStage("Aceita");
      break;
    case "book":
      requireStage("OS aberta", "Agendada");
      if (!validDay(action.day) || action.day < dayAt(now))
        throw new Error("Escolha hoje ou uma data futura.");
      if (row.date === action.day)
        throw new Error("Escolha uma nova data para reagendar.");
      break;
    case "toggle":
      requireStage("Agendada");
      if (
        !Number.isInteger(action.index) ||
        action.index < 0 ||
        action.index >= tasks.length
      )
        throw new Error("Item inválido.");
      break;
    case "photo":
      requireStage("Agendada");
      if (row.photo) throw new Error("A foto já foi anexada.");
      break;
    case "approve":
      requireStage("Agendada");
      if (pending(row))
        throw new Error(
          "Emissão bloqueada. Conclua o checklist e anexe a foto de exemplo.",
        );
      break;
    case "pay":
      requireStage("Aprovada");
      break;
    case "deliver":
      requireStage("Paga");
      break;
  }
}

export type Inspections = {
  rows: Inspection[];
  next: number;
  account?: string;
};
export function change(
  state: Inspections,
  id: number,
  role: string,
  action: Action,
  now: number,
): Inspections {
  const current = state.rows.find((row) => row.id === id);
  validate(current, role, action, now, state.account);
  const stamp = (text: string) => ({ text, by: role, when: now });
  if (action.type === "create") {
    const row: Inspection = {
      id: state.next,
      site: action.site,
      service: action.service,
      stage: "Proposta",
      date: "",
      checks: tasks.map(() => false),
      photo: false,
      log: [stamp("Proposta criada")],
    };
    return { ...state, next: state.next + 1, rows: [row, ...state.rows] };
  }
  if (!current) throw new Error("Vistoria não encontrada.");
  if (action.type === "delete")
    return { ...state, rows: state.rows.filter((row) => row.id !== id) };
  const row = {
    ...current,
    checks: [...current.checks],
    log: [...current.log],
  };
  const record = (text: string, stage: Step = row.stage) => {
    row.stage = stage;
    row.log.push(stamp(text));
  };
  switch (action.type) {
    case "edit":
      row.site = action.site;
      row.service = action.service;
      record("Proposta revisada");
      break;
    case "accept":
      record("Proposta aceita", "Aceita");
      break;
    case "open":
      record("Ordem de serviço aberta", "OS aberta");
      break;
    case "book":
      record(row.date ? "Visita reagendada" : "Visita agendada", "Agendada");
      row.date = action.day;
      break;
    case "toggle":
      row.checks[action.index] = !row.checks[action.index];
      record(
        tasks[action.index] +
          (row.checks[action.index] ? " · OK" : " · pendente"),
      );
      break;
    case "photo":
      row.photo = true;
      record("Foto de exemplo anexada");
      break;
    case "approve":
      if (row.id === 101) row.code = "DEMO-01";
      else if (action.code?.startsWith("V1.")) row.code = action.code;
      else throw new Error("Referência indisponível. Tente emitir de novo.");
      record("Laudo aprovado", "Aprovada");
      record("Certificado emitido");
      record("Cobrança gerada");
      break;
    case "pay":
      record("Pagamento registrado", "Paga");
      break;
    case "deliver":
      record("Certificado entregue ao cliente", "Entregue");
      break;
    case "cancel":
      record("Vistoria cancelada", "Cancelada");
      break;
  }
  return {
    ...state,
    rows: state.rows.map((entry) => (entry.id === id ? row : entry)),
  };
}

export function seed(now = Date.now()): Inspections {
  const stages: Step[] = [
    "Agendada",
    "Proposta",
    "OS aberta",
    "Agendada",
    "Aceita",
    "Proposta",
    "Cancelada",
  ];
  return {
    next: 108,
    rows: stages.map((stage, i) => {
      const log: Audit[] = [];
      const earlier = (hours: number) =>
        now - (hours + (i === 3 ? 72 : 0)) * 3600000;
      log.push({ text: "Proposta criada", by: admin, when: earlier(96) });
      if (stage !== "Proposta")
        log.push({ text: "Proposta aceita", by: owner, when: earlier(72) });
      if (stage === "Agendada" || stage === "OS aberta")
        log.push({
          text: "Ordem de serviço aberta",
          by: admin,
          when: earlier(48),
        });
      if (stage === "Agendada")
        log.push({ text: "Visita agendada", by: admin, when: earlier(24) });
      if (stage === "Cancelada")
        log.push({ text: "Vistoria cancelada", by: admin, when: earlier(12) });
      if (!i)
        log.push({
          text: "Dois itens conferidos",
          by: field,
          when: earlier(1),
        });
      return {
        id: 101 + i,
        site: sites[[0, 0, 1, 2, 3, 4, 0][i]],
        service: i % services.length,
        stage,
        date: stage === "Agendada" ? dayAt(now, i === 3 ? -2 : 0) : "",
        checks: [!i, !i, false],
        photo: false,
        log,
      };
    }),
  };
}
