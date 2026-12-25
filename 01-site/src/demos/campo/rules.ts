import type { Audit } from "../vistoria/rules";
import { dateLabel, dayAt, validDay } from "../vistoria/time";

export const technicians = ["Nina Luz", "Caio Vale", "Lia Sol"];
export const clients = [
  "Hotel Mirante",
  "Loja Cais",
  "Centro Ágata",
  "Escola Nuvem",
  "Pousada Ilha",
  "Bistrô Horizonte",
  "Clínica Brisa",
  "Estúdio Lírio",
  "Mercado Jardim",
  "Galeria Sete",
];
export const equipment = [
  "Split 18 mil BTU",
  "Bomba de água",
  "Ventilador axial",
  "Bebedouro industrial",
  "Split 12 mil BTU",
];
export const buildings = [
  "Recepção",
  "Sala técnica",
  "Auditório",
  "Bloco B",
  "Escritório",
];
export const services = [
  "Manutenção preventiva",
  "Ajuste de ruído",
  "Instalação",
  "Avaliação técnica",
];
export type Device = {
  id: number;
  client: number;
  model: string;
  area: string;
};
export const installed: Device[] = equipment.map((model, i) => ({
  id: i + 1,
  model,
  client: [1, 2, 3, 1, 4][i],
  area: buildings[i],
}));
export const codeOf = (id: number) => "DEMO-" + String(id).padStart(2, "0");
export const scanDevice = (code: string | null) =>
  installed.find((d) => codeOf(d.id) === code);

export type Customer = { id: number; name: string };
export type Booking = {
  device: number;
  service: string;
  tech: string;
  day: string;
  start: number;
  duration: number;
};
export type Order = Booking & {
  id: number;
  stage: "Agendada" | "Confirmada" | "Em visita" | "Concluída" | "Cancelada";
  reminder: boolean;
  photo: boolean;
  signed: boolean;
  updated: boolean;
  log: Audit[];
};
export type FieldState = {
  orders: Order[];
  customers: Customer[];
  devices: Device[];
  next: number;
  serial: number;
};
export const active = (order: Order) =>
  !["Concluída", "Cancelada"].includes(order.stage);
export const clock = (mins: number) =>
  String(Math.floor(mins / 60)).padStart(2, "0") +
  ":" +
  String(mins % 60).padStart(2, "0");
export const slots = Array.from({ length: 20 }, (_, i) => 8 * 60 + i * 30);

export function availableWindows(orders: Order[], day: string, tech: string) {
  const windows: { start: number; end: number }[] = [];
  const booked = orders
    .filter((o) => active(o) && o.day === day && o.tech === tech)
    .sort((a, b) => a.start - b.start);
  let next = 480;
  for (const order of booked) {
    if (order.start > next) windows.push({ start: next, end: order.start });
    next = Math.max(next, order.start + order.duration);
  }
  if (next < 1080) windows.push({ start: next, end: 1080 });
  return windows;
}

export function canView(state: FieldState, order: Order, role: string) {
  if (role === "Cliente")
    return state.devices.find((d) => d.id === order.device)?.client === 1;
  if (role === "Técnico") return order.tech === technicians[0];
  return role === "Gestor" || role === "Atendente";
}

export function checkBooking(
  state: FieldState,
  booking: Booking,
  now: number,
  skip?: number,
) {
  if (
    !state.devices.some((d) => d.id === booking.device) ||
    !technicians.includes(booking.tech) ||
    !services.includes(booking.service)
  )
    throw new Error("Selecione um equipamento, um serviço e um profissional.");
  if (!validDay(booking.day) || booking.day < dayAt(now))
    throw new Error("Use hoje ou uma data futura.");
  if (
    !slots.includes(booking.start) ||
    ![30, 60, 90, 120].includes(booking.duration) ||
    booking.start + booking.duration > 1080
  )
    throw new Error("A visita deve começar e terminar entre 8h e 18h.");
  const overlap = state.orders.find(
    (o) =>
      o.id !== skip &&
      active(o) &&
      o.day === booking.day &&
      (o.tech === booking.tech || o.device === booking.device) &&
      o.start < booking.start + booking.duration &&
      booking.start < o.start + o.duration,
  );
  if (overlap)
    throw new Error(
      "Conflito de agenda com a OS " +
        overlap.id +
        ". " +
        (overlap.tech === booking.tech ? "Profissional" : "Equipamento") +
        " ocupado de " +
        clock(overlap.start) +
        " a " +
        clock(overlap.start + overlap.duration) +
        ". Escolha outro horário.",
    );
}

export type Action =
  | { type: "book" | "edit"; booking: Booking }
  | {
      type:
        | "confirm"
        | "remind"
        | "start"
        | "update"
        | "photo"
        | "sign"
        | "clear"
        | "close"
        | "cancel";
    };

export function apply(
  state: FieldState,
  id: number,
  role: string,
  action: Action,
  now: number,
): FieldState {
  const dispatch = role === "Gestor" || role === "Atendente",
    execute = role === "Gestor" || role === "Técnico";
  const stamp = (text: string) => ({ text, by: role, when: now });
  const label = (b: Booking) =>
    dateLabel(b.day) + " · " + clock(b.start) + " · " + b.tech;
  const denied = () => {
    throw new Error("Ação reservada ao gestor ou atendente.");
  };
  if (action.type === "book") {
    if (!dispatch) return denied();
    const b = action.booking;
    checkBooking(state, b, now);
    const row: Order = {
      ...b,
      id: state.next,
      stage: "Agendada",
      photo: false,
      signed: false,
      updated: false,
      reminder: false,
      log: [stamp("OS aberta para " + label(b))],
    };
    return { ...state, next: state.next + 1, orders: [row, ...state.orders] };
  }
  const original = state.orders.find((o) => o.id === id);
  if (!original || !canView(state, original, role))
    throw new Error("Ordem indisponível neste perfil.");
  if (!active(original)) throw new Error("Esta ordem já foi encerrada.");
  const row = { ...original, log: [...original.log] };
  const visit = row.stage === "Em visita";
  if (
    ["start", "update", "photo", "sign", "clear", "close"].includes(
      action.type,
    ) &&
    !execute
  )
    throw new Error("Mude para Gestor ou Técnico para registrar a visita.");
  if (
    ["update", "photo", "sign", "clear", "close"].includes(action.type) &&
    !visit
  )
    throw new Error("Inicie a visita antes de registrar a execução.");
  if (["edit", "confirm", "start", "remind"].includes(action.type) && visit)
    throw new Error("Esta visita já começou.");
  switch (action.type) {
    case "edit":
      if (!dispatch) return denied();
      checkBooking(state, action.booking, now, id);
      Object.assign(row, action.booking);
      row.stage = "Agendada";
      row.reminder = false;
      row.log.push(stamp("OS atualizada para " + label(action.booking)));
      break;
    case "cancel":
      if (!dispatch || (visit && role !== "Gestor")) return denied();
      row.stage = "Cancelada";
      row.log.push(stamp("OS cancelada · horário liberado"));
      break;
    case "confirm":
      if (!dispatch && role !== "Cliente") return denied();
      if (row.stage !== "Agendada") throw new Error("Visita já confirmada.");
      row.stage = "Confirmada";
      row.log.push(stamp("Confirmação simulada"));
      break;
    case "remind":
      if (!dispatch) return denied();
      if (row.reminder) throw new Error("Lembrete já simulado.");
      row.reminder = true;
      row.log.push(stamp("Lembrete simulado · nenhum envio"));
      break;
    case "start":
      row.stage = "Em visita";
      row.log.push(stamp("Visita iniciada"));
      break;
    case "update":
      if (row.updated) throw new Error("Diagnóstico já registrado.");
      row.updated = true;
      row.log.push(stamp("Diagnóstico registrado · ajuste realizado"));
      break;
    case "photo":
      if (row.photo) throw new Error("Foto já anexada.");
      row.photo = true;
      row.log.push(stamp("Foto de exemplo anexada"));
      break;
    case "sign":
      if (row.signed) throw new Error("Assinatura já registrada.");
      row.signed = true;
      row.log.push(stamp("Assinatura de treino registrada"));
      break;
    case "clear":
      if (!row.signed) throw new Error("Nenhuma assinatura registrada.");
      row.signed = false;
      row.log.push(stamp("Assinatura de treino removida"));
      break;
    case "close":
      if (!row.photo || !row.signed)
        throw new Error("Registre a foto de exemplo e a assinatura de treino.");
      row.stage = "Concluída";
      row.log.push(stamp("Visita concluída · horário liberado"));
      break;
  }
  return { ...state, orders: state.orders.map((o) => (o.id === id ? row : o)) };
}

export type Registry =
  | { type: "customer"; id?: number; name: string }
  | { type: "device"; id?: number; client: number; model: string; area: string }
  | { type: "removeDevice" | "removeCustomer"; id: number };

export function register(
  state: FieldState,
  role: string,
  action: Registry,
): FieldState {
  if (!["Gestor", "Atendente"].includes(role))
    throw new Error("Somente o gestor e o atendente podem alterar cadastros.");
  const customer =
    action.type === "customer" || action.type === "removeCustomer";
  if (action.id !== undefined) {
    const source = customer ? state.customers : state.devices;
    if (!source.some((r) => r.id === action.id) || action.id < 10)
      throw new Error(
        "O cadastro de exemplo está vinculado ao QR e é protegido.",
      );
    if (customer && state.devices.some((d) => d.client === action.id))
      throw new Error(
        "Cliente com equipamento vinculado. Preserve o histórico.",
      );
    if (!customer && state.orders.some((o) => o.device === action.id))
      throw new Error("Equipamento com OS vinculada. Preserve o histórico.");
  }
  const id = action.id ?? state.serial;
  const serial = action.id === undefined ? id + 1 : state.serial;
  switch (action.type) {
    case "removeDevice":
      return { ...state, devices: state.devices.filter((d) => d.id !== id) };
    case "removeCustomer":
      return {
        ...state,
        customers: state.customers.filter((c) => c.id !== id),
      };
    case "customer":
      if (
        !clients.includes(action.name) ||
        state.customers.some((c) => c.name === action.name && c.id !== id)
      )
        throw new Error("Selecione outro cliente fictício.");
      return {
        ...state,
        serial,
        customers: [
          { id, name: action.name },
          ...state.customers.filter((c) => c.id !== id),
        ],
      };
    case "device":
      if (
        !equipment.includes(action.model) ||
        !buildings.includes(action.area) ||
        !state.customers.some((c) => c.id === action.client)
      )
        throw new Error("Confira o modelo, local e cliente selecionados.");
      return {
        ...state,
        serial,
        devices: [
          { id, client: action.client, model: action.model, area: action.area },
          ...state.devices.filter((d) => d.id !== id),
        ],
      };
  }
}

export function fieldSeed(now = Date.now()): FieldState {
  const stages: Order["stage"][] = [
    "Em visita",
    "Agendada",
    "Confirmada",
    "Agendada",
    "Agendada",
    "Cancelada",
    "Concluída",
  ];
  const orders = stages.map((stage, i) => {
    const log: Audit[] = [
      {
        by: "Atendente",
        when: now - 4 * 86400000,
        text: "OS aberta e visita agendada",
      },
    ];
    if (i === 0 || i === 2)
      log.push({
        by: "Cliente",
        when: now - 86400000,
        text: "Confirmação simulada",
      });
    if (i === 0)
      log.push({ by: "Técnico", when: now - 1800000, text: "Visita iniciada" });
    if (i === 5)
      log.push({ by: "Gestor", when: now - 86400000, text: "OS cancelada" });
    if (i === 6)
      log.push({
        by: "Técnico",
        when: now - 2 * 86400000,
        text: "Visita concluída com foto e assinatura de treino",
      });
    return {
      id: 241 + i,
      device: [1, 2, 3, 4, 5, 2, 1][i],
      service: services[i % services.length],
      tech: technicians[[0, 1, 2, 0, 1, 0, 0][i]],
      day: dayAt(now, [0, 0, 0, 0, -1, 1, -2][i]),
      start: [540, 540, 630, 840, 960, 900, 480][i],
      duration: 60,
      stage,
      photo: i === 6,
      signed: i === 6,
      updated: i === 6,
      reminder: false,
      log,
    };
  });
  return {
    orders,
    devices: [...installed],
    customers: clients.slice(0, 4).map((name, i) => ({ id: i + 1, name })),
    next: 248,
    serial: 10,
  };
}
