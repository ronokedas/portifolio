import { existsSync } from "node:fs";
import {
  database,
  databasePath,
  hash,
  HOUR,
  reserve,
  transaction,
  type Store,
} from "./db";
import type { Lead } from "./validation";
import { demos, categorias, label } from "./options";

const business = "5591989340275";
const home = "https://www.4dtech.com.br/portifolio";
export type Result = {
  state:
    "desligado" | "falhou" | "aceito" | "enviado" | "desconhecido" | "simulado";
  code?: number;
};
export interface Gateway {
  active: () => boolean;
  send: (recipient: string, message: string) => Promise<Result>;
}

export function testMessage(demo: string) {
  return [
    "4D Tech - Sistemas",
    "Olá! Este é o teste único de WhatsApp que você pediu no nosso portfólio.",
    "Exemplo de automação: ao registrar um pagamento, o sistema cancela o lembrete de cobrança.",
    "Portfólio: " + home,
    "Demonstração: " +
      home +
      "/demos/" +
      (Object.hasOwn(demos, demo) ? demo : "cobranca"),
    "Orçamento com Rosano: https://wa.me/" + business,
    "Para parar os testes: " + home + "/privacidade",
  ].join("\n");
}

export function outgoing(
  lead: Lead,
  kind: "teste" | "aviso",
  id: number,
): [string, string] {
  if (kind === "teste") return [lead.telefone, testMessage(lead.demo)];
  const summary =
    lead.finalidade === "teste"
      ? "Teste único. Sem autorização para contato comercial."
      : "Solicitação de orçamento. " + label(categorias, lead.categoria) + ".";
  return [
    business,
    [
      "4D Tech - Sistemas",
      "Pedido #" + id + " · " + summary,
      "Abra pelo túnel privado: http://127.0.0.1:43871/portifolio/admin#" + id,
    ].join("\n"),
  ];
}

export async function deliver(
  transport: () => Promise<Response>,
): Promise<Result> {
  try {
    const response = await transport();
    const code = response.status;
    if (!response.ok) {
      await response.body?.cancel();
      return {
        code,
        state: code >= 500 || code === 408 ? "desconhecido" : "falhou",
      };
    }
    const payload: unknown = await response.json().catch(() => null);
    const status =
      payload && typeof payload === "object" && "status" in payload
        ? payload.status
        : null;
    if (status === "success") return { code, state: "enviado" };
    if (status === "accepted" || status === "queued")
      return { code, state: "aceito" };
    if (status === "error" || status === "failed")
      return { code, state: "falhou" };
    return { code, state: "desconhecido" };
  } catch {
    return { state: "desconhecido" };
  }
}

// Único ponto com acesso ao endereço do provedor. Revalidado imediatamente antes de cada chamada.
function endpoint(mode: "public" | "pilot") {
  if (
    process.env.WHATSAPP_MODE !== mode ||
    process.env.WHATSAPP_POLICY_OK !== "1" ||
    existsSync(databasePath() + ".stop") ||
    process.env.NODE_ENV === "test" ||
    process.env.NODE_TEST_CONTEXT
  )
    return null;
  if (
    mode === "public" &&
    (process.env.WHATSAPP_PILOT_CONFIRMED !== "1" ||
      process.env.TRUST_CADDY !== "1" ||
      process.env.PORTFOLIO_ORIGIN !== "https://www.4dtech.com.br")
  )
    return null;
  try {
    const url = new URL(process.env.WHATSAPP_API_URL || "");
    return ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password
      ? url
      : null;
  } catch {
    return null;
  }
}

async function post(
  mode: "public" | "pilot",
  number: string,
  message: string,
): Promise<Result> {
  const url = endpoint(mode);
  if (!url || (mode === "pilot" && number !== business))
    return { state: "desligado" };
  return deliver(() =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ number, message }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    }),
  );
}

export const whatsapp: Gateway = {
  active: () =>
    Boolean(
      endpoint("public") &&
      database()
        .db.prepare("SELECT 1 FROM piloto WHERE estado='enviado'")
        .get(),
    ),
  send: (number, message) => post("public", number, message),
};

export async function runPilot({ db, secret }: Store) {
  if (!endpoint("pilot")) throw new Error("Piloto desativado.");
  const now = Date.now();
  transaction(db, () => {
    if (
      db.prepare("SELECT 1 FROM piloto").get() ||
      db
        .prepare("SELECT 1 FROM bloqueios WHERE chave=?")
        .get(hash(secret, "telefone", business)) ||
      !reserve(db, "global", 30, HOUR, now)
    )
      throw new Error("Piloto bloqueado.");
    db.prepare("INSERT INTO piloto VALUES(1,?,'enviando',NULL)").run(now);
  });
  const result = await post("pilot", business, testMessage("cobranca"));
  db.prepare("UPDATE piloto SET estado=?,codigo=? WHERE unico=1").run(
    result.state,
    result.code ?? null,
  );
  return result;
}
