import test from "node:test";
import assert from "node:assert/strict";
import {
  sampleInvoice,
  registerPayment,
  undoPayment,
} from "../src/demos/cobranca/payment";
import {
  apply,
  example,
  nextMonth,
  replies,
  status,
  totals,
  type Action,
  type Crm,
} from "../src/demos/cobranca/rules";
import {
  idleState,
  LIMIT,
  WARNING,
  session,
} from "../src/demos/shared/session";

const now = new Date("2026-01-01T02:15:00Z");
function seed() {
  return example(now);
}
function act(data: Crm, action: Action, role = "Administrador") {
  const result = apply(data, role, action, now);
  assert.equal(result.error, false, result.message);
  return result.state;
}
function denied(data: Crm, action: Action, role = "Administrador") {
  const result = apply(data, role, action, now);
  assert.equal(result.error, true);
  assert.equal(result.state, data);
}

test("prévia descarta a ação, baixa e estorno são idempotentes", () => {
  const paid = registerPayment(sampleInvoice);
  assert.equal(paid.balance, 0);
  assert.deepEqual(paid.reminders, []);
  assert.equal(registerPayment(paid), paid);
  assert.equal(sampleInvoice.balance, 48000);
  assert.deepEqual(sampleInvoice.reminders, ["15h"]);
  assert.deepEqual(undoPayment(undoPayment(paid)), sampleInvoice);
});

test("baixa no CRM remove só o aviso de hoje e não afeta o próximo período", () => {
  const data = seed();
  const before = totals(data.invoices);
  const due = act(data, { type: "due", id: 101 });
  const paid = act(due, { type: "pay", id: 101 }, "Financeiro");
  assert.equal(paid.invoices[0].paid, true);
  assert.equal(paid.invoices[0].balance, 0);
  assert.deepEqual(totals(paid.invoices), {
    open: before.open - 48000,
    received: before.received + 48000,
    queued: before.queued - 1,
  });
  assert.deepEqual(paid.invoices[1], data.invoices[1]);
  assert.deepEqual(paid.invoices[1].reminders, ["15h"]);
  denied(paid, { type: "pay", id: 101 });
  denied(paid, { type: "cancel", id: 101 });
  denied(paid, { type: "due", id: 101 });
  const checked = act(paid, { type: "run", id: 101 });
  assert.deepEqual(checked.messages, data.messages);
  assert.match(checked.history[0].text, /pago/);
  const undone = act(checked, { type: "undo", id: 101 });
  assert.deepEqual(undone.invoices, data.invoices);
  denied(undone, { type: "undo", id: 101 });
});

test("aviso já processado não é reenfileirado pelo estorno", () => {
  const data = seed();
  denied(data, { type: "run", id: 102 });
  const due = act(data, { type: "due", id: 102 });
  const sent = act(due, { type: "run", id: 102 });
  assert.equal(sent.messages.length, data.messages.length + 1);
  assert.equal(sent.messages.at(-1)?.time, "15:00");
  denied(sent, { type: "run", id: 102 });
  denied(sent, { type: "due", id: 102 });
  const undone = act(act(sent, { type: "pay", id: 102 }), {
    type: "undo",
    id: 102,
  });
  assert.deepEqual(undone.invoices[1].reminders, []);
  denied(undone, { type: "run", id: 102 });
  assert.deepEqual(undone.messages, sent.messages);
});

test("calendário da simulação usa Brasília, inclusive na virada do ano e fim do mês", () => {
  const data = seed();
  assert.equal(data.today, "2025-12-31");
  assert.equal(data.invoices[1].due, "2026-01-31");
  assert.equal(nextMonth(data.invoices[1].due), "2026-02-28");
  assert.equal(nextMonth("2028-01-31"), "2028-02-29");
  assert.deepEqual(
    data.invoices.map((i) => status(i, data.today)),
    [
      "Vence hoje",
      "Em aberto",
      "Em aberto",
      "Em atraso",
      "Paga",
      "Paga",
      "Em aberto",
      "Cancelada",
    ],
  );
});

test("cadastro, edição e cancelamento preservam o vínculo com o mês seguinte", () => {
  const data = seed();
  const action = {
    type: "bill",
    contact: 3,
    due: "2025-12-31",
    amount: 12001,
    recurring: true,
  } as const;
  for (const amount of [0, -1, 1.1, Number.NaN, 100000000])
    denied(data, { ...action, amount });
  denied(data, { ...action, due: "2026-02-30" });
  denied(data, { ...action, contact: 123 });
  const created = act(data, action);
  const [bill, next] = created.invoices;
  assert.equal(bill.next, next.id);
  assert.equal(next.due, "2026-01-31");
  assert.equal(
    totals(created.invoices).open,
    totals(data.invoices).open + 24002,
  );
  denied(created, { ...action, id: bill.id, contact: 2 });
  const edited = act(created, { ...action, id: bill.id, amount: 34000 });
  assert.equal(edited.invoices[0].balance, 34000);
  const canceled = act(edited, { type: "cancel", id: bill.id });
  assert.deepEqual(canceled.invoices[1], next);
  assert.equal(
    totals(canceled.invoices).open,
    totals(data.invoices).open + 12001,
  );
  denied(canceled, { type: "pay", id: bill.id });
  denied(canceled, { ...action, id: bill.id });
});

test("funil aceita somente empresas de treino, respeita duplicidade e impede exclusão com vínculos", () => {
  const data = seed();
  const add = { type: "contact", name: "Casa do Caju", stage: "Novo" } as const;
  denied(data, { ...add, name: "Nome digitado" });
  denied(data, { ...add, stage: "Pendente" });
  denied(data, { type: "remove", id: 1 });
  const created = act(data, add, "Atendimento");
  denied(created, add);
  const id = created.contacts[0].id;
  const moved = act(created, { ...add, id, stage: "Ativo" });
  assert.equal(moved.contacts.filter((c) => c.stage === "Ativo").length, 5);
  const removed = act(moved, { type: "remove", id });
  assert.deepEqual(removed.contacts, data.contacts);
  denied(removed, { type: "remove", id });
  denied(removed, { ...add, id });
});

test("perfis recusam ações reservadas mesmo sem passar pela interface", () => {
  const data = seed();
  for (const role of ["Cliente", "Atendimento", "Desconhecido"]) {
    for (const type of ["due", "cancel", "pay", "undo", "run"] as const)
      denied(data, { type, id: 101 }, role);
    denied(data, { type: "bot", prompt: 0, reply: 0 }, role);
  }
  denied(data, { type: "remove", id: 7 }, "Financeiro");
  denied(
    data,
    { type: "contact", name: "Casa do Caju", stage: "Novo" },
    "Cliente",
  );
  denied(
    data,
    { type: "chat", contact: 2, choice: 0, incoming: true },
    "Cliente",
  );
  denied(
    data,
    { type: "chat", contact: 1, choice: 0, incoming: false },
    "Cliente",
  );
  denied(
    data,
    { type: "chat", contact: 1, choice: 0, incoming: false },
    "Financeiro",
  );
});

test("respostas rápidas e chatbot são locais, com opção de atendimento humano", () => {
  const data = seed();
  const incoming = {
    type: "chat",
    contact: 1,
    choice: 0,
    incoming: true,
  } as const;
  const config = act(data, { type: "bot", prompt: 0, reply: 3 });
  const answered = act(config, incoming, "Cliente");
  assert.equal(answered.messages.at(-1)?.text, replies[3]);
  const manual = act(answered, { type: "bot", prompt: 0, reply: -1 });
  const pending = act(manual, incoming, "Cliente");
  assert.equal(pending.messages.length, answered.messages.length + 1);
  assert.equal(pending.messages.at(-1)?.author, "Cliente");
  const reply = act(
    pending,
    { ...incoming, incoming: false, choice: 5 },
    "Atendimento",
  );
  assert.equal(reply.messages.at(-1)?.text, replies[5]);
  denied(reply, { ...incoming, choice: 99 });
  denied(reply, { type: "bot", prompt: 99, reply: 1 });
});

test("sessão avisa com cinco minutos de antecedência e expira aos sessenta", () => {
  const start = now.getTime();
  assert.equal(idleState(start, start + WARNING - 1), "active");
  assert.equal(idleState(start, start + WARNING), "warning");
  assert.equal(idleState(start, start + LIMIT - 1), "warning");
  assert.equal(idleState(start, start + LIMIT), "expired");
  assert.equal(idleState(Number.NaN, start), "expired");
  assert.equal(idleState(start, start - 1), "expired");
});

test("restauração, dados corrompidos e mudança de versão só limpam a demo selecionada", () => {
  const before = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  const storage = new Map<string, string>();
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      setItem: (k: string, v: string) => storage.set(k, v),
      getItem: (k: string) => storage.get(k),
      removeItem: (k: string) => storage.delete(k),
    },
  });
  try {
    const a = session("cobranca");
    const b = session("gestao");
    a.save("state", seed());
    b.save("state", "intacto");
    assert.deepEqual(a.load<Crm>("state")?.invoices[0], seed().invoices[0]);
    a.remove();
    assert.equal(a.load("state"), null);
    storage.set("4d-demo:cobranca:state", "{");
    assert.equal(a.load("state"), null);
    storage.set(
      "4d-demo:cobranca:state",
      JSON.stringify({ version: 0, data: 1 }),
    );
    assert.equal(a.load("state"), null);
    assert.equal(b.load("state"), "intacto");
  } finally {
    if (before) Object.defineProperty(globalThis, "sessionStorage", before);
    else Reflect.deleteProperty(globalThis, "sessionStorage");
  }
});
