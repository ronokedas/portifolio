import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { backup } from "node:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  DAY,
  HOUR,
  openStore,
  purge,
  transaction,
  type Store,
} from "../src/server/db";
import { parseLead, phone, type Purpose } from "../src/server/validation";
import {
  authorizedMode,
  outgoing,
  deliver,
  whatsapp,
  runPilot,
  type Gateway,
  type Result,
} from "../src/server/whatsappService";
import { optOut, publicEvent, submit } from "../src/server/leads";
import { list, change, csvCell, exportContacts } from "../src/server/panel";
import {
  authorize,
  enabled,
  login,
  logout,
  session,
  adminHost,
} from "../src/server/auth";
import {
  checkOrigin,
  clientIp,
  HttpError,
  readJson,
  safe,
} from "../src/server/http";

const secret = randomBytes(32).toString("hex");
const start = Date.parse("2026-12-24T03:00:00Z");
const cell = "(91) 90000-0000";
const memory = () => openStore(":memory:", secret);
const status = (s: number) => (e: unknown) =>
  e instanceof HttpError && e.status === s;
const payload = () => ({
  id: randomUUID(),
  nome: "Contato Fictício",
  telefone: cell,
  site: "",
  consentimento: true,
  versao: "1",
  origem: "demo",
  demo: "campo",
});
const lead = (purpose: Purpose = "teste", n = 0) =>
  parseLead(
    {
      ...payload(),
      telefone: "919" + String(n).padStart(8, "0"),
      ...(purpose === "orcamento"
        ? { categoria: "campo", necessidade: "=Teste de exportação" }
        : {}),
    },
    purpose,
  );

function mock(send?: Gateway["send"]) {
  const calls: string[][] = [];
  const gateway: Gateway = {
    active: () => true,
    async send(...args) {
      calls.push(args);
      return send ? send(...args) : { state: "enviado", code: 200 };
    },
  };
  return { gateway, calls };
}
const count = (store: Store, table: string) =>
  Number(store.db.prepare("SELECT count(*) AS n FROM " + table).get()?.n);

test("celular brasileiro, nome, finalidade, versão e autorização obrigatória", () => {
  for (const input of [cell, "+55 91 90000-0000", "5591900000000"])
    assert.equal(phone(input), "5591900000000");
  for (const input of [
    "+1 1199999999",
    "20990000000",
    "(91) 3333-2020",
    "99999999999",
    "91900000000@g.us",
    "91900000000,91900000000",
    null,
    91900000000,
  ]) {
    assert.throws(() => phone(input), status(400));
  }
  for (const patch of [
    { site: "bot" },
    { site: undefined },
    { consentimento: false },
    { versao: "2" },
    { origem: "link" },
    { demo: "__proto__" },
    { nome: "https://example.test" },
    { id: "duplicado" },
    { message: "x" },
    { url: "x" },
    { destinatario: cell },
    { number: cell },
  ]) {
    assert.throws(
      () => parseLead({ ...payload(), ...patch }, "teste"),
      status(400),
    );
  }
  assert.equal(parseLead({ ...payload(), nome: "" }, "teste").nome, "");
  const quote = { ...payload(), categoria: "loja", necessidade: "Estoque" };
  for (const patch of [
    { nome: "" },
    { necessidade: "" },
    { necessidade: "x".repeat(601) },
    { categoria: "toString" },
  ]) {
    assert.throws(
      () => parseLead({ ...quote, ...patch }, "orcamento"),
      status(400),
    );
  }
});

test("origem exata, IP encaminhado só por configuração, limite em bytes e erros privados", async (t) => {
  const previous = process.env;
  process.env = {
    ...previous,
    TRUST_CADDY: "0",
    PORTFOLIO_ORIGIN: "https://www.example.test",
  };
  t.after(() => {
    process.env = previous;
  });
  const headers = {
    host: "www.example.test",
    origin: "https://www.example.test",
    "content-type": "application/json",
    "x-real-ip": "203.0.113.1",
  };
  const request = (patch: Record<string, string> = {}, body = "{}") =>
    new Request(headers.origin, {
      method: "POST",
      headers: { ...headers, ...patch },
      body,
    });
  assert.deepEqual(await readJson(request()), {});
  assert.equal(clientIp(request()), "local");
  process.env.TRUST_CADDY = "1";
  assert.equal(clientIp(request()), "203.0.113.1");
  assert.throws(
    () =>
      clientIp(request({ "x-real-ip": "", "x-forwarded-for": "192.0.2.1" })),
    status(403),
  );
  await assert.rejects(
    readJson(request({ origin: "https://attacker.invalid" })),
    status(403),
  );
  await assert.rejects(readJson(request({ host: "localhost" })), status(403));
  await assert.rejects(
    readJson(request({ "sec-fetch-site": "cross-site" })),
    status(403),
  );
  await assert.rejects(
    readJson(request({ "content-type": "text/plain" })),
    status(415),
  );
  for (const body of ["null", "[]", "{"])
    await assert.rejects(readJson(request({}, body)), status(400));
  await assert.rejects(readJson(request({}, '{"a":"🌟"}'), 10), status(413));
  const err = await safe(() => {
    throw new Error("DADO_PRIVADO");
  });
  assert.equal(err.status, 503);
  assert.doesNotMatch(await err.text(), /DADO_PRIVADO/);
});

test("matriz do provedor exige 2xx e confirmação no JSON e nunca guarda a resposta bruta", async () => {
  const cases: [number, unknown, Result["state"]][] = [
    [200, "success", "enviado"],
    [201, "success", "enviado"],
    [200, "error", "falhou"],
    [202, "accepted", "aceito"],
    [200, "queued", "aceito"],
    [200, null, "desconhecido"],
    [400, "success", "falhou"],
    [429, "success", "falhou"],
    [500, "success", "desconhecido"],
    [503, "error", "desconhecido"],
  ];
  for (const [code, status, state] of cases) {
    const result = await deliver(async () =>
      Response.json({ status, pii: cell }, { status: code }),
    );
    assert.deepEqual(result, { state, code });
  }
  assert.deepEqual(await deliver(async () => new Response("não é JSON")), {
    state: "desconhecido",
    code: 200,
  });
  assert.deepEqual(
    await deliver(async () => {
      throw new Error("timeout");
    }),
    { state: "desconhecido" },
  );
});

test("autorização do titular permite apenas o piloto e não libera visitantes", () => {
  const pilot = {
    WHATSAPP_MODE: "pilot",
    WHATSAPP_OWNER_TEST: "1",
    NODE_ENV: "production",
  } as const;
  assert.equal(authorizedMode("pilot", pilot), true);
  assert.equal(
    authorizedMode("pilot", { ...pilot, WHATSAPP_OWNER_TEST: "0" }),
    false,
  );
  assert.equal(authorizedMode("public", pilot), false);
  const live = {
    ...pilot,
    WHATSAPP_MODE: "public",
    TRUST_CADDY: "1",
    PORTFOLIO_ORIGIN: "https://www.4dtech.com.br",
  };
  assert.equal(authorizedMode("pilot", live), false);
  assert.equal(authorizedMode("public", live), false);
  assert.equal(
    authorizedMode("public", { ...live, WHATSAPP_OPERATOR_APPROVED: "1" }),
    false,
  );
  assert.equal(
    authorizedMode("public", { ...live, WHATSAPP_PILOT_CONFIRMED: "1" }),
    false,
  );
  assert.equal(
    authorizedMode("public", {
      ...live,
      WHATSAPP_OPERATOR_APPROVED: "1",
      WHATSAPP_PILOT_CONFIRMED: "1",
    }),
    true,
  );
});

test("modo desligado e piloto nunca acessam a rede na suíte", async () => {
  const store = memory();
  assert.equal(whatsapp.active(), false);
  await assert.rejects(runPilot(store));
  await assert.rejects(
    submit(store, lead(), "ip", whatsapp, start),
    status(503),
  );
  assert.equal(count(store, "leads"), 0);
  const receipt = await submit(store, lead("orcamento"), "ip", whatsapp, start);
  assert.equal(receipt.ok, true);
  assert.equal(list(store, {}, start).rows[0].aviso, "desligado");
  store.db.close();
});

test("duas abas e novo envio de uma chave produzem no máximo uma mensagem e um aviso", async () => {
  const store = memory();
  const { gateway, calls } = mock();
  const data = lead();
  const a = submit(store, data, "ip1", gateway, start);
  const b = submit(store, data, "ip2", gateway, start);
  await assert.rejects(b, status(409));
  assert.match((await a).mensagem, /Enviado/);
  assert.equal(
    (await submit(store, data, "ip1", gateway, start + 1000)).ok,
    true,
  );
  await assert.rejects(
    submit(store, { ...data, nome: "Alterado" }, "ip1", gateway, start + 5000),
    status(409),
  );
  assert.equal(calls.length, 2);
  assert.equal(calls[0][0], data.telefone);
  assert.match(
    calls[0][1],
    /^4D Tech - Sistemas[\s\S]+\/demos\/campo[\s\S]+\/privacidade/,
  );
  assert.equal(calls[1][1].includes(data.telefone), false);
  assert.equal(calls[1][1].includes(data.nome), false);
  assert.equal(count(store, "leads"), 1);
  assert.equal(count(store, "tentativas"), 2);
  assert.equal(list(store, {}, start).metrics.teste, 1);
  store.db.close();
});

const budget = () =>
  parseLead(
    {
      ...payload(),
      nome: "José Silva",
      versao: "2",
      categoria: "vistoria",
      necessidade: "Descrição privada do projeto.",
    },
    "orcamento",
  );
test("orçamento identifica temas, pede contexto e leva a resposta ao comercial sem expor o texto livre", () => {
  const data = budget();
  data.necessidade =
    "Quero gerar laudos em PDF automaticamente. Preciso anexar fotos e coletar a assinatura do cliente. Informação privada https://example.test";
  const [number, message] = outgoing(data, "teste", 42);
  assert.equal(number, data.telefone);
  assert.match(message, /Fotos e assinatura, Laudos em PDF/);
  assert.match(message, /ramo da sua empresa/);
  assert.match(message, /60 dias grátis/);
  assert.match(message, /Sem compromisso e sem cobrança automática/);
  assert.doesNotMatch(message, /privada|example\.test/);
  const link = new URL(
    message.split("\n").find((line) => line.startsWith("https://wa.me/"))!,
  );
  assert.equal(link.pathname, "/5591989340275");
  assert.match(link.searchParams.get("text")!, /#42[\s\S]+vistoria/);
  assert.doesNotMatch(decodeURIComponent(link.href), /José|Silva|privada/);
  const [, other] = outgoing({ ...data, categoria: "cobranca" }, "teste", 43);
  assert.match(other, /Quantas cobranças/);
  assert.doesNotMatch(other, /laudo/i);
});
test("orçamento envia confirmação ao número preenchido e aviso privado uma só vez", async () => {
  const store = memory(),
    { gateway, calls } = mock(),
    data = budget();
  const first = await submit(store, data, "ip", gateway, start);
  assert.match(first.mensagem, /Enviamos uma confirmação automática/);
  assert.equal(first.pedido, 1);
  assert.deepEqual(
    await submit(store, data, "ip", gateway, start + 1000),
    first,
  );
  assert.equal(calls.length, 2);
  assert.equal(calls[0][0], data.telefone);
  assert.match(
    calls[0][1],
    /^4D Tech - Sistemas\nOlá, José![\s\S]+#1[\s\S]+demos\/vistoria/,
  );
  assert.doesNotMatch(calls[0][1], /privada|Silva|127\.0\.0\.1/);
  assert.equal(calls[1][0], "5591989340275");
  assert.equal(list(store, {}, start).metrics.teste, undefined);
  assert.equal(list(store, {}, start).rows[0].teste, "enviado");
  await assert.rejects(
    submit(store, lead(), "ip", gateway, start + 1000),
    status(429),
  );
  store.db.close();
});
test("orçamento salvo com retorno honesto quando o envio não é confirmado", async () => {
  for (const state of [
    "falhou",
    "desconhecido",
    "aceito",
    "desligado",
  ] as const) {
    const store = memory(),
      { gateway, calls } = mock(async () => ({ state }));
    const data = budget();
    const receipt = await submit(store, data, "ip", gateway, start);
    assert.ok(receipt.ok);
    assert.doesNotMatch(receipt.mensagem, /Enviamos uma confirmação/);
    assert.equal(count(store, "leads"), 1);
    await submit(store, data, "ip", gateway, start + 1);
    assert.equal(calls.length, 2);
    store.db.close();
  }
});
test("destinatário comercial recebe uma única mensagem e consentimento antigo não gera confirmação", async () => {
  const store = memory(),
    { gateway, calls } = mock();
  await submit(
    store,
    { ...budget(), telefone: "5591989340275" },
    "ip",
    gateway,
    start,
  );
  assert.equal(calls.length, 1);
  await submit(store, lead("orcamento"), "ip", gateway, start + 1000);
  assert.equal(calls.length, 2);
  assert.equal(calls[1][0], "5591989340275");
  store.db.close();
});
test("bloqueio na gravação impede saída e reverte as reservas", async () => {
  const store = memory();
  const { gateway, calls } = mock();
  store.db.exec(
    "CREATE TRIGGER fail BEFORE INSERT ON tentativas BEGIN SELECT RAISE(ABORT,'disco'); END;",
  );
  await assert.rejects(submit(store, lead(), "ip", gateway, start), /disco/);
  assert.equal(calls.length, 0);
  assert.equal(count(store, "leads"), 0);
  assert.equal(count(store, "limites"), 0);
  store.db.close();
});

test("espera 90 s, dois por número em 24 h, aviso único por 30 min, cinco por IP/hora", async () => {
  const store = memory(),
    { gateway, calls } = mock();
  await submit(store, lead(), "ip", gateway, start);
  await assert.rejects(
    submit(store, lead(), "outra", gateway, start + 89_999),
    status(429),
  );
  await submit(store, lead(), "ip", gateway, start + 90_000);
  assert.equal(calls.length, 3);
  await assert.rejects(
    submit(store, lead(), "outra", gateway, start + 180_000),
    status(429),
  );
  for (let n = 1; n <= 3; n++)
    await submit(store, lead("teste", n), "ip", gateway, start + 180_000);
  await assert.rejects(
    submit(store, lead("teste", 4), "ip", gateway, start + 180_001),
    status(429),
  );
  await submit(store, lead("teste", 4), "ip", gateway, start + HOUR);
  await submit(store, lead(), "ip", gateway, start + DAY);
  assert.equal(calls.length, 13);
  store.db.close();
});

test("teto global inclui avisos, orçamento permanece armazenado mesmo sem capacidade", async () => {
  const store = memory(),
    { gateway, calls } = mock();
  for (let n = 1; n <= 15; n++)
    await submit(store, lead("teste", n), String(n), gateway, start);
  await assert.rejects(
    submit(store, lead("teste", 16), "outro", gateway, start),
    status(429),
  );
  assert.equal(calls.length, 30);
  await submit(store, lead("orcamento", 16), "outro", gateway, start);
  assert.equal(list(store, {}, start).rows[0].aviso, "limite");
  await submit(store, lead("teste", 16), "outro", gateway, start + HOUR);
  assert.equal(calls.length, 32);
  store.db.close();
});

test("resultado incerto trava novo pedido até conferência e falha de aviso não repete o teste", async () => {
  const store = memory();
  const { gateway, calls } = mock(async () => {
    throw new Error("timeout");
  });
  await assert.rejects(
    submit(store, lead(), "ip", gateway, start),
    status(409),
  );
  await assert.rejects(
    submit(store, lead(), "ip", gateway, start + 2 * HOUR),
    status(409),
  );
  assert.equal(calls.length, 2);
  change(
    store,
    { acao: "conciliar", id: 1, confirmar: true },
    start + 2 * HOUR,
  );
  const ok = mock(async (number) =>
    number === lead().telefone ? { state: "aceito" } : { state: "falhou" },
  );
  const result = await submit(
    store,
    lead(),
    "ip",
    ok.gateway,
    start + 2 * HOUR,
  );
  assert.match(result.mensagem, /aceita/);
  assert.equal(list(store, {}, start + 2 * HOUR).rows[0].aviso, "falhou");
  assert.equal(ok.calls.length, 2);
  assert.equal(
    (await submit(store, lead("orcamento"), "ip", gateway, start + 2 * HOUR))
      .ok,
    true,
  );
  assert.equal(calls.length, 3);
  store.db.close();
});

test("chave de desligamento e bloqueio são reavaliados antes de cada saída", async () => {
  const store = memory();
  let enabled = true;
  const { gateway, calls } = mock(async () => {
    enabled = false;
    return { state: "enviado" };
  });
  gateway.active = () => enabled;
  await submit(store, lead(), "ip", gateway, start);
  assert.equal(calls.length, 1);
  assert.equal(list(store, {}, start).rows[0].aviso, "desligado");
  const other = mock(async () => {
    optOut(
      store,
      { telefone: lead("teste", 2).telefone, bloquear: true, site: "" },
      "ip",
      start,
    );
    return { state: "enviado" };
  });
  await submit(store, lead("teste", 2), "ip", other.gateway, start);
  assert.equal(other.calls.length, 1);
  assert.equal(list(store, {}, start).rows[0].aviso, "bloqueado");
  store.db.close();
});

test("eventos agregados, etapa e CSV sem fórmulas, descarte e exclusão com confirmação", async () => {
  const store = memory();
  const { gateway } = mock();
  const event = { evento: "conversa", origem: "demo", demo: "campo" };
  publicEvent(store, event, "ip", start);
  publicEvent(store, event, "ip", start + 1000);
  assert.throws(
    () => publicEvent(store, { ...event, telefone: cell }, "ip", start),
    status(400),
  );
  assert.throws(
    () => publicEvent(store, { ...event, evento: "qualificado" }, "ip", start),
    status(400),
  );
  await submit(store, lead("orcamento"), "ip", gateway, start);
  await submit(store, lead(), "ip", gateway, start);
  for (let n = 0; n < 2; n++)
    change(store, { acao: "etapa", id: 1, etapa: "qualificado" }, start + DAY);
  const q = list(
    store,
    {
      etapa: "qualificado",
      busca: "(91) 90000",
      de: "2026-12-24",
      ate: "2026-12-24",
    },
    start + DAY,
  );
  assert.equal(q.total, 1);
  assert.equal(q.metrics.conversa, 2);
  assert.equal(q.metrics.qualificado, undefined);
  assert.equal(list(store, {}, start + DAY).metrics.qualificado, 1);
  assert.equal(list(store, {}, start + DAY).metrics.recebido, 1);
  assert.equal(list(store, { busca: "#2" }, start + DAY).rows[0].id, 2);
  assert.equal(list(store, { origem: "inicio" }, start + DAY).total, 0);
  assert.throws(
    () => list(store, { de: "2026-02-29" }, start + DAY),
    status(400),
  );
  const response = exportContacts(store, {}, start + DAY);
  assert.match(response.headers.get("cache-control") || "", /no-store/);
  assert.match(await response.text(), /"'=Teste de exportação"/);
  for (const value of ["=a", " @a", "+a", "-5", "\t+a"])
    assert.ok(csvCell(value).startsWith("\"'"));
  assert.throws(
    () => change(store, { acao: "excluir", id: 1 }, start + DAY),
    status(400),
  );
  transaction(store.db, () => purge(store.db, start + 30 * DAY));
  assert.equal(count(store, "leads"), 1);
  assert.equal(count(store, "tentativas"), 1);
  assert.equal(list(store, {}, start + 90 * DAY).total, 1);
  assert.equal(list(store, {}, start + 91 * DAY).total, 0);
  assert.equal(count(store, "limites"), 0);
  store.db.close();
});

test("autenticação privada, limite persistente, CSRF, expiração e logout", (t) => {
  const store = memory();
  const previous = process.env;
  process.env = { ...previous, ADMIN_PASSWORD: "" };
  t.after(() => {
    process.env = previous;
    store.db.close();
  });
  const headers = new Headers({
    host: adminHost,
    origin: "http://" + adminHost,
  });
  assert.equal(enabled(headers), false);
  const password = randomBytes(32).toString("hex");
  process.env.ADMIN_PASSWORD = password;
  assert.equal(enabled(new Headers({ host: "www.4dtech.com.br" })), false);
  assert.equal(enabled(headers), true);
  checkOrigin(headers, true);
  assert.throws(
    () =>
      checkOrigin(
        new Headers({ host: adminHost, origin: "https://www.4dtech.com.br" }),
        true,
      ),
    status(403),
  );
  for (let n = 0; n < 5; n++) assert.equal(login(store, "errada", start), null);
  assert.throws(() => login(store, password, start), status(429));
  const now = start + HOUR / 4;
  const cookie = login(store, password, now);
  assert.ok(cookie);
  assert.match(cookie, /Path=\/portifolio; HttpOnly; SameSite=Strict; Secure/);
  assert.throws(() => authorize(store, headers, now), status(401));
  headers.set("cookie", cookie.split(";")[0]);
  const auth = session(store, headers, now);
  assert.ok(auth);
  assert.throws(() => authorize(store, headers, now), status(403));
  headers.set("x-csrf-token", auth.csrf);
  assert.equal(authorize(store, headers, now).key, auth.key);
  assert.equal(session(store, headers, now + HOUR), null);
  assert.match(logout(store, auth.key, now), /Max-Age=0/);
  assert.equal(session(store, headers, now), null);
});

test("reinício, cópia consistente e restauração conservam limites e bloqueios", async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "portfolio-test-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const file = join(directory, "test.sqlite"),
    copy = join(directory, "restore.sqlite");
  const store = openStore(file, secret);
  const { gateway } = mock();
  await submit(store, lead(), "ip", gateway, start);
  store.db.close();
  assert.throws(() => openStore(file, randomUUID()), /chave/);
  const next = openStore(file, secret);
  await assert.rejects(
    submit(next, lead(), "ip", gateway, start + 1),
    status(429),
  );
  optOut(next, { telefone: cell, bloquear: true, site: "" }, "ip", start + 2);
  change(next, { acao: "excluir", id: 1, confirmar: true }, start + 3);
  await backup(next.db, copy);
  next.db.close();
  const restored = openStore(copy, secret);
  assert.equal(
    restored.db.prepare("PRAGMA integrity_check").get()?.integrity_check,
    "ok",
  );
  assert.equal(list(restored, {}, start + 100 * DAY).total, 0);
  await assert.rejects(
    submit(restored, lead(), "ip", gateway, start + 100 * DAY),
    status(409),
  );
  assert.equal(count(restored, "bloqueios"), 1);
  restored.db.close();
});
