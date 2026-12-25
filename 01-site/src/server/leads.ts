import { randomUUID } from "node:crypto";
import {
  audit,
  DAY,
  hash,
  HOUR,
  purge,
  reserve,
  suppress,
  transaction,
  type Store,
} from "./db";
import { HttpError } from "./http";
import {
  attribution,
  fields,
  phone,
  requireValid,
  type Body,
  type Lead,
} from "./validation";
import {
  business,
  outgoing,
  type Gateway,
  type Result,
} from "./whatsappService";

const timeZone = "America/Belem";
const dateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const limited = () =>
  new HttpError(
    429,
    "Limite de pedidos atingido. Aguarde antes de tentar novamente.",
  );
const blocked = () =>
  new HttpError(
    409,
    "Não podemos processar esse pedido. Para conversar, use o WhatsApp comercial.",
  );

export function metric(
  { db }: Store,
  now: number,
  evento: string,
  origem: string,
  demo: string,
) {
  db.prepare(
    `INSERT INTO metricas VALUES(?,?,?,?,1)
    ON CONFLICT(dia,evento,origem,demo) DO UPDATE SET total=total+1`,
  ).run(dateFormatter.format(now), evento, origem, demo);
}

export function publicEvent(
  store: Store,
  data: Body,
  ip: string,
  now = Date.now(),
) {
  fields(data, ["evento", "origem", "demo"]);
  const { origem, demo } = attribution(data);
  const event = data.evento;
  requireValid(
    typeof event === "string" &&
      ["visita", "demo", "tarefa", "conversa"].includes(event),
  );
  transaction(store.db, () => {
    if (!reserve(store.db, hash(store.secret, "acessos", ip), 120, 60_000, now))
      throw limited();
    metric(store, now, event, origem, demo);
  });
}

export function optOut(store: Store, data: Body, ip: string, now = Date.now()) {
  fields(data, ["site", "telefone", "bloquear"]);
  requireValid(data.site === "" && data.bloquear === true);
  const key = hash(store.secret, "telefone", phone(data.telefone));
  transaction(store.db, () => {
    if (!reserve(store.db, hash(store.secret, "bloqueios", ip), 10, HOUR, now))
      throw limited();
    suppress(store.db, key, now);
    audit(store.db, now, "preferencias");
  });
  return {
    ok: true,
    mensagem:
      "Bloqueio registrado. Não enviaremos novos testes ou retornos para esse número.",
  };
}

type Booking = {
  id: number;
  duplicate?: string;
  test: boolean;
  notify: boolean;
  recipient?: string;
};

function book(
  store: Store,
  lead: Lead,
  ip: string,
  now: number,
  gateway: Gateway,
): Booking {
  const { db, secret } = store;
  const key = hash(secret, "telefone", lead.telefone);
  const request = hash(secret, "id", lead.id);
  const payload = hash(secret, "pedido", JSON.stringify(lead));
  const test = lead.finalidade === "teste";
  const enabled = gateway.active();
  purge(db, now);
  if (db.prepare("SELECT 1 FROM bloqueios WHERE chave=?").get(key))
    throw blocked();
  const existing = db
    .prepare(
      `SELECT l.id, payload_hash, estado FROM leads l
    LEFT JOIN tentativas t ON t.lead=l.id AND t.tipo='teste' WHERE request_hash=?`,
    )
    .get(request);
  if (existing) {
    if (existing.payload_hash !== payload)
      throw new HttpError(409, "Pedido alterado. Revise e envie novamente.");
    return {
      id: Number(existing.id),
      duplicate: String(existing.estado || "registrado"),
      test,
      notify: false,
    };
  }
  if (test && !enabled)
    throw new HttpError(
      503,
      "Teste automático indisponível. Use o WhatsApp comercial.",
    );
  const pending = db
    .prepare(
      `SELECT 1 FROM leads l JOIN tentativas t ON t.lead=l.id
      WHERE phone_key=? AND tipo='teste' AND estado IN ('reservado','enviando','desconhecido')`,
    )
    .get(key);
  if (test && pending) throw blocked();
  const scope = lead.finalidade + ":" + key;
  if (
    !reserve(db, hash(secret, lead.finalidade + ":ip", ip), 5, HOUR, now) ||
    !reserve(db, "espera:" + scope, 1, 90_000, now) ||
    !reserve(db, scope, test ? 2 : 5, DAY, now)
  )
    throw limited();

  const id = Number(
    db
      .prepare(
        `INSERT INTO leads
    (request_hash,payload_hash,phone_key,nome,telefone,finalidade,versao,origem,demo,categoria,necessidade,criado,atualizado)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(
        request,
        payload,
        key,
        lead.nome,
        lead.telefone,
        lead.finalidade,
        lead.versao,
        lead.origem,
        lead.demo,
        lead.categoria,
        lead.necessidade,
        now,
        now,
      ).lastInsertRowid,
  );
  const attempt = db.prepare(
    "INSERT INTO tentativas(lead,tipo,estado) VALUES(?,?,?)",
  );
  // No esquema v1, 'teste' é o envio ao titular e 'aviso' é o interno.
  // A finalidade do pedido diferencia teste de confirmação de orçamento.
  const requested = test || lead.versao === "2";
  let recipient = "desligado";
  let notice = "desligado";
  if (enabled) {
    if (requested) {
      if (pending) recipient = "bloqueado";
      else if (
        reserve(db, "destino:" + key, 1, 90_000, now) &&
        reserve(db, "destino-dia:" + key, 2, DAY, now) &&
        reserve(db, hash(secret, "destino-ip", ip), 5, HOUR, now) &&
        reserve(db, "global", 30, HOUR, now)
      )
        recipient = "reservado";
      else recipient = "limite";
      if (test && recipient !== "reservado") throw limited();
    }
    if (
      lead.telefone === business ||
      !reserve(db, "aviso:" + scope, 1, HOUR / 2, now)
    )
      notice = "repetido";
    else notice = reserve(db, "global", 30, HOUR, now) ? "reservado" : "limite";
  }
  attempt.run(id, "aviso", notice);
  if (requested) attempt.run(id, "teste", recipient);
  if (!test) metric(store, now, "orcamento", lead.origem, lead.demo);
  return { id, test, notify: notice === "reservado", recipient };
}

async function dispatch(
  store: Store,
  gateway: Gateway,
  lead: Lead,
  id: number,
  kind: "aviso" | "teste",
  now: number,
) {
  const { db } = store;
  const state = transaction(db, () => {
    const row = db
      .prepare(
        `SELECT t.estado, b.chave FROM tentativas t
      JOIN leads l ON l.id=t.lead LEFT JOIN bloqueios b ON b.chave=l.phone_key
      WHERE t.lead=? AND t.tipo=?`,
      )
      .get(id, kind);
    if (!row || row.estado !== "reservado") return "bloqueado";
    const next = row.chave
      ? "bloqueado"
      : gateway.active()
        ? "enviando"
        : "desligado";
    db.prepare(
      "UPDATE tentativas SET estado=?,referencia=? WHERE lead=? AND tipo=?",
    ).run(next, randomUUID(), id, kind);
    return next;
  });
  if (state !== "enviando") return state;
  const started = Date.now();
  let outcome: Result;
  try {
    outcome = await gateway.send(...outgoing(lead, kind, id));
  } catch {
    outcome = { state: "desconhecido" };
  }
  transaction(db, () => {
    db.prepare(
      "UPDATE tentativas SET estado=?,codigo=?,duracao=? WHERE lead=? AND tipo=? AND estado='enviando'",
    ).run(
      outcome.state,
      outcome.code ?? null,
      Math.max(0, Date.now() - started),
      id,
      kind,
    );
    if (
      kind === "teste" &&
      lead.finalidade === "teste" &&
      ["enviado", "aceito"].includes(outcome.state)
    )
      metric(store, now, "teste", lead.origem, lead.demo);
  });
  return outcome.state;
}

function receipt(test: boolean, state: string, id: number) {
  if (!test)
    return {
      ok: true,
      pedido: id,
      mensagem:
        state === "enviado"
          ? "Enviamos uma confirmação automática para o seu WhatsApp. Vamos entrar em contato para entender sua rotina e preparar uma apresentação sem compromisso."
          : state === "aceito"
            ? "A confirmação está na fila de envio. Aguarde a mensagem no seu WhatsApp."
            : ["enviando", "desconhecido", "reservado"].includes(state)
              ? "Seu pedido está salvo, mas o envio pelo WhatsApp ainda não foi confirmado. Não precisa enviar o formulário de novo."
              : "Seu pedido está salvo. Não enviamos a confirmação automática. Se preferir, fale com Rosano pelo WhatsApp.",
    };
  if (state === "enviado")
    return { ok: true, mensagem: "Enviado. Confira seu WhatsApp." };
  if (state === "aceito")
    return {
      ok: true,
      mensagem: "Solicitação aceita. Aguarde a mensagem no WhatsApp.",
    };
  if (state === "simulado")
    return {
      ok: true,
      mensagem: "Simulação registrada. Nenhuma mensagem foi enviada.",
    };
  if (state === "falhou")
    throw new HttpError(
      502,
      "O envio falhou. Aguarde pelo menos 90 segundos antes de tentar novamente.",
    );
  if (state === "bloqueado" || state === "desligado") throw blocked();
  throw new HttpError(
    409,
    "Envio ainda sem confirmação. Não repita o pedido. Fale com Rosano pelo WhatsApp comercial.",
  );
}

export async function submit(
  store: Store,
  lead: Lead,
  ip: string,
  gateway: Gateway,
  now = Date.now(),
) {
  const booking = transaction(store.db, () =>
    book(store, lead, ip, now, gateway),
  );
  const { test, id, notify, duplicate } = booking;
  if (duplicate) return receipt(test, duplicate, id);
  const state =
    booking.recipient === "reservado"
      ? await dispatch(store, gateway, lead, id, "teste", now)
      : booking.recipient || "registrado";
  if (notify) {
    // O pedido já foi confirmado em disco. Mesmo se a gravação do aviso falhar, nunca reenviar.
    try {
      await dispatch(store, gateway, lead, id, "aviso", now);
    } catch {
      /* A reserva sem confirmação permanece disponível para conferência no painel. */
    }
  }
  return receipt(test, state, id);
}
