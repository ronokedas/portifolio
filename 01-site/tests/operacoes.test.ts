import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { issue, validity, verify } from "../src/app/api/certificado/signature";
import { issueRequest } from "../src/app/api/certificado/issuer";
import { openStore } from "../src/server/db";
import { dayAt, validDay } from "../src/demos/vistoria/time";
import {
  billed,
  change,
  pending,
  seed,
  sites,
  visible,
} from "../src/demos/vistoria/rules";
import {
  active,
  apply,
  availableWindows,
  canView,
  checkBooking,
  clients,
  codeOf,
  equipment,
  fieldSeed,
  installed,
  register,
  scanDevice,
  services,
  technicians,
  buildings,
  type Booking,
} from "../src/demos/campo/rules";

const now = Date.parse("2026-12-25T02:55:00Z");
const admin = "Administrador",
  manager = "Gestor",
  tech = "Técnico",
  finance = "Financeiro",
  customer = "Cliente";

test("datas da visita respeitam a virada do dia em Brasília", () => {
  assert.equal(dayAt(now), "2026-12-24");
  assert.equal(dayAt(now + 300000), "2026-12-25");
  assert.equal(dayAt(now, 1), "2026-12-25");
  assert.equal(validDay("2027-02-29"), false);
  assert.equal(validDay("2028-02-29"), true);
  assert.equal(validDay("2027-13-01"), false);
});

test("vistoria guiada exige checklist, evidência e autorização, faz uma cobrança e mantém auditoria", () => {
  const original = seed(now);
  assert.equal(pending(original.rows[0]), 2);
  assert.throws(
    () => change(original, 101, admin, { type: "approve" }, now),
    /Emissão bloqueada/,
  );
  let state = change(original, 101, tech, { type: "toggle", index: 2 }, now);
  assert.throws(
    () => change(state, 101, admin, { type: "approve" }, now),
    /Emissão bloqueada/,
  );
  state = change(state, 101, tech, { type: "photo" }, now);
  assert.throws(
    () => change(state, 101, tech, { type: "approve" }, now),
    /Administrador/,
  );
  assert.equal(visible(state.rows[0], finance), false);
  state = change(state, 101, admin, { type: "approve" }, now);
  assert.equal(state.rows[0].code, "DEMO-01");
  assert.equal(state.rows.filter(billed).length, 1);
  assert.equal(visible(state.rows[0], finance), true);
  assert.throws(
    () => change(state, 101, admin, { type: "approve" }, now),
    /Etapa/,
  );
  assert.throws(
    () => change(state, 101, admin, { type: "deliver" }, now),
    /Etapa/,
  );
  assert.throws(
    () => change(state, 101, admin, { type: "pay" }, now),
    /Financeiro/,
  );
  state = change(state, 101, finance, { type: "pay" }, now);
  assert.throws(
    () => change(state, 101, finance, { type: "pay" }, now),
    /Etapa/,
  );
  state = change(state, 101, admin, { type: "deliver" }, now);
  assert.equal(state.rows[0].stage, "Entregue");
  assert.deepEqual(
    state.rows[0].log.slice(-5).map((e) => e.text),
    [
      "Laudo aprovado",
      "Certificado emitido",
      "Cobrança gerada",
      "Pagamento registrado",
      "Certificado entregue ao cliente",
    ],
  );
  assert.deepEqual(
    state.rows[0].log.slice(-5).map((e) => e.by),
    [admin, admin, admin, finance, admin],
  );
  assert.equal(pending(original.rows[0]), 2);
  assert.deepEqual(seed(now), original);
});

test("proposta livre pertence ao cliente, só pode ser excluída antes do aceite e exige referência de emissão", () => {
  let state = change(
    seed(now),
    0,
    admin,
    { type: "create", site: sites[2], service: 1 },
    now,
  );
  const id = state.rows[0].id;
  assert.equal(id, 108);
  assert.equal(
    change(state, id, admin, { type: "delete" }, now).rows.length,
    7,
  );
  assert.throws(
    () => change(state, id, customer, { type: "accept" }, now),
    /indisponível/,
  );
  state = change(
    { ...state, account: sites[2] },
    id,
    customer,
    { type: "accept" },
    now,
  );
  assert.throws(
    () => change(state, id, admin, { type: "delete" }, now),
    /Etapa/,
  );
  state = change(state, id, admin, { type: "open" }, now);
  assert.throws(
    () => change(state, id, admin, { type: "book", day: dayAt(now, -1) }, now),
    /futura/,
  );
  state = change(state, id, admin, { type: "book", day: dayAt(now) }, now);
  for (const index of [0, 1, 2])
    state = change(state, id, tech, { type: "toggle", index }, now);
  state = change(state, id, tech, { type: "photo" }, now);
  assert.throws(
    () => change(state, id, admin, { type: "approve" }, now),
    /Referência/,
  );
  const code = issue(randomBytes(32).toString("hex"), now);
  assert.equal(
    change(state, id, admin, { type: "approve", code }, now).rows[0].code,
    code,
  );
  assert.equal(
    change(state, id, admin, { type: "cancel" }, now).rows[0].stage,
    "Cancelada",
  );
});

test("referência anônima é aleatória, específica do emissor e válida por uma hora", () => {
  const key = randomBytes(32).toString("hex");
  const code = issue(key, now);
  assert.notEqual(code, issue(key, now));
  assert.equal(verify(code, key, now).status, "valid");
  assert.equal(verify(code, key, now - 1).status, "invalid");
  assert.equal(verify(code, key, now + validity - 1).status, "valid");
  assert.equal(verify(code, key, now + validity).status, "expired");
  assert.equal(verify(code, key + "2", now).status, "invalid");
  assert.equal(verify("inexistente", key, now).status, "invalid");
  assert.equal(
    verify(code.replace(String(now), String(now - 1)), key, now).status,
    "invalid",
  );
});

test("emissão recebe somente objeto vazio, rejeita origem indevida, limita pedidos concorrentes e libera cota após a janela", async () => {
  const store = openStore(":memory:", randomBytes(32).toString("hex"));
  const host = new URL(
    process.env.PORTFOLIO_ORIGIN || "https://www.4dtech.com.br",
  );
  const request = (time: number, body = "{}", origin = host.origin) =>
    issueRequest(
      new Request(host.origin + "/portifolio/api/certificado", {
        method: "POST",
        headers: {
          host: host.host,
          origin,
          "Content-Type": "application/json",
          "X-Real-IP": "192.0.2.10",
        },
        body,
      }),
      () => store,
      time,
    );
  try {
    assert.equal((await request(now, '{"nome":"teste"}')).status, 400);
    assert.equal(
      (await request(now, "{}", "https://example.invalid")).status,
      403,
    );
    const responses = await Promise.all(
      Array.from({ length: 14 }, () => request(now)),
    );
    assert.equal(responses.filter((r) => r.status === 200).length, 12);
    assert.equal(responses.filter((r) => r.status === 429).length, 2);
    const data = await responses.find((r) => r.ok)!.json();
    assert.deepEqual(Object.keys(data), ["codigo"]);
    assert.equal(verify(data.codigo, store.secret, now).status, "valid");
    assert.equal((await request(now + validity)).status, 200);
  } finally {
    store.db.close();
  }
});

const booking: Booking = {
  device: 1,
  service: services[0],
  day: dayAt(now),
  tech: technicians[0],
  start: 540,
  duration: 60,
};
test("agenda apresenta faixas livres ordenadas e une horários após cancelamento", () => {
  const state = fieldSeed(now);
  const free = (s: typeof state) =>
    availableWindows(s.orders, dayAt(now), technicians[0]);
  assert.deepEqual(free(state), [
    { start: 480, end: 540 },
    { start: 600, end: 840 },
    { start: 900, end: 1080 },
  ]);
  const updated = apply(state, 244, manager, { type: "cancel" }, now);
  assert.deepEqual(free(updated), [
    { start: 480, end: 540 },
    { start: 600, end: 1080 },
  ]);
});
test("agenda recusa sobreposição parcial ou total por profissional e equipamento, aceita visitas adjacentes", () => {
  const state = fieldSeed(now);
  for (const start of [510, 540, 570])
    assert.throws(
      () => checkBooking(state, { ...booking, start }, now),
      /Conflito/,
    );
  assert.throws(
    () => checkBooking(state, { ...booking, device: 5 }, now),
    /Profissional/,
  );
  assert.throws(
    () => checkBooking(state, { ...booking, tech: technicians[2] }, now),
    /Equipamento/,
  );
  assert.throws(
    () => checkBooking(state, { ...booking, start: 1050 }, now),
    /18h/,
  );
  assert.doesNotThrow(() =>
    checkBooking(state, { ...booking, start: 480 }, now),
  );
  assert.doesNotThrow(() =>
    checkBooking(state, { ...booking, start: 600 }, now),
  );
});

test("ordem guiada libera o horário uma vez e não compartilha a assinatura ou a foto com outra sessão", () => {
  const original = fieldSeed(now);
  const step = (
    type: "close" | "sign" | "photo" | "clear" | "update",
    role = tech,
  ) => apply(state, 241, role, { type }, now);
  let state = original;
  assert.throws(() => step("close", "Atendente"), /Gestor/);
  assert.throws(() => step("close"), /foto/);
  state = step("photo");
  state = step("update");
  state = step("sign");
  state = step("clear");
  assert.throws(() => step("close"), /assinatura/);
  state = step("sign");
  state = step("close");
  assert.equal(active(state.orders[0]), false);
  assert.equal(canView(state, state.orders[0], customer), true);
  assert.equal(canView(state, state.orders[1], customer), false);
  assert.equal(canView(state, state.orders[1], tech), false);
  assert.throws(() => step("close"), /encerrada/);
  assert.doesNotThrow(() => checkBooking(state, booking, now));
  assert.deepEqual(original, fieldSeed(now));
  assert.equal(original.orders[0].signed, false);
  assert.equal(original.orders[0].photo, false);
});

test("QR aponta só para equipamentos predefinidos e a nova ordem preserva vínculos e histórico ao reagendar e cancelar", () => {
  for (const d of installed) assert.deepEqual(scanDevice(codeOf(d.id)), d);
  assert.equal(scanDevice("DEMO-10"), undefined);
  const future = { ...booking, day: dayAt(now, 1) };
  let state = fieldSeed(now);
  assert.throws(
    () => apply(state, 0, customer, { type: "book", booking: future }, now),
    /gestor/,
  );
  state = apply(state, 0, manager, { type: "book", booking: future }, now);
  const id = state.orders[0].id;
  assert.equal(id, 248);
  state = apply(state, id, customer, { type: "confirm" }, now);
  state = apply(state, id, "Atendente", { type: "remind" }, now);
  assert.throws(
    () => apply(state, id, manager, { type: "remind" }, now),
    /já simulado/,
  );
  assert.throws(
    () => apply(state, id, manager, { type: "edit", booking }, now),
    /Conflito/,
  );
  state = apply(
    state,
    id,
    manager,
    { type: "edit", booking: { ...future, start: 720 } },
    now,
  );
  assert.equal(state.orders[0].reminder, false);
  assert.equal(state.orders[0].stage, "Agendada");
  state = apply(state, id, manager, { type: "cancel" }, now);
  assert.equal(state.orders[0].stage, "Cancelada");
  assert.equal(state.orders[0].log.length, 5);
  assert.throws(
    () => apply(state, id, manager, { type: "start" }, now),
    /encerrada/,
  );
});

test("cadastros livres podem ser revisados e excluídos somente enquanto não há dependências", () => {
  let state = register(fieldSeed(now), manager, {
    type: "customer",
    name: clients[5],
  });
  const id = state.customers[0].id;
  state = register(state, manager, { type: "customer", name: clients[6], id });
  assert.throws(
    () => register(state, customer, { type: "removeCustomer", id }),
    /gestor/,
  );
  assert.equal(state.customers[0].name, clients[6]);
  state = register(state, manager, {
    type: "device",
    client: id,
    model: equipment[0],
    area: buildings[0],
  });
  const device = state.devices[0].id;
  assert.throws(
    () => register(state, manager, { type: "removeCustomer", id }),
    /vinculado/,
  );
  assert.throws(
    () => register(state, manager, { type: "removeDevice", id: 1 }),
    /protegido/,
  );
  const attached = apply(
    state,
    0,
    manager,
    { type: "book", booking: { ...booking, device, start: 720 } },
    now,
  );
  assert.throws(
    () => register(attached, manager, { type: "removeDevice", id: device }),
    /vinculada/,
  );
  state = register(state, manager, { type: "removeDevice", id: device });
  state = register(state, manager, { type: "removeCustomer", id });
  assert.equal(state.customers.length, 4);
});
