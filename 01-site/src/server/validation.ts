import { HttpError } from "./http";
import { categorias, demos, origens } from "./options";

export type Purpose = "teste" | "orcamento";
export type Body = Record<string, unknown>;

export function requireValid(
  test: unknown,
  message = "Confira os campos informados.",
): asserts test {
  if (!test) throw new HttpError(400, message);
}

export function fields(data: Body, allowed: string[]) {
  requireValid(Object.keys(data).every((key) => allowed.includes(key)));
}

export function phone(value: unknown) {
  const message = "Informe um celular brasileiro com DDD.";
  requireValid(
    typeof value === "string" && /^\+?[\d ().-]{11,24}$/.test(value),
    message,
  );
  const digits = value.replace(/\D/g, "");
  const local =
    digits.length === 13 && digits.startsWith("55") ? digits.slice(2) : digits;
  requireValid(
    (!value.startsWith("+") || digits.length === 13) &&
      /^(?:1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])9\d{8}$/.test(
        local,
      ) &&
      !/^(\d)\1{10}$/.test(local),
    message,
  );
  return "55" + local;
}

function text(value: unknown, min: number, max: number, hint: string) {
  requireValid(typeof value === "string", hint);
  const clean = value.trim().normalize("NFC");
  requireValid(
    clean.length >= min &&
      clean.length <= max &&
      !/[\p{Cc}\p{Cf}]/u.test(clean.replace(/\r?\n/g, "")),
    hint,
  );
  return clean;
}

export function attribution(data: Body) {
  const { origem, demo } = data;
  requireValid(typeof origem === "string" && Object.hasOwn(origens, origem));
  requireValid(
    demo == null || (typeof demo === "string" && Object.hasOwn(demos, demo)),
  );
  return { origem, demo: demo || "" };
}

export function parseLead(data: Body, finalidade: Purpose) {
  const quote = finalidade === "orcamento";
  fields(data, [
    "id",
    "nome",
    "telefone",
    "origem",
    "versao",
    "demo",
    "consentimento",
    "site",
    ...(quote ? ["categoria", "necessidade"] : []),
  ]);
  requireValid(data.site === "");
  requireValid(
    data.consentimento === true &&
      (data.versao === "1" || (quote && data.versao === "2")),
    "Confirme a autorização para este pedido.",
  );
  requireValid(
    typeof data.id === "string" &&
      /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
        data.id,
      ),
  );
  const nome =
    !quote && (data.nome == null || data.nome === "")
      ? ""
      : text(data.nome, quote ? 2 : 1, 80, "Confira o tamanho do nome.");
  requireValid(
    !nome || (/^[\p{L}\p{M} .’'-]+$/u.test(nome) && /\p{L}/u.test(nome)),
    "Confira o nome.",
  );
  const categoria = quote ? data.categoria : "";
  requireValid(
    typeof categoria === "string" &&
      (!quote || Object.hasOwn(categorias, categoria)),
    "Escolha o tipo de sistema.",
  );
  const necessidade = quote
    ? text(
        data.necessidade,
        5,
        600,
        "Descreva a necessidade em 5 a 600 caracteres.",
      )
    : "";
  return {
    id: data.id.toLowerCase(),
    nome,
    telefone: phone(data.telefone),
    finalidade,
    versao: data.versao,
    ...attribution(data),
    categoria,
    necessidade,
  };
}

export type Lead = ReturnType<typeof parseLead>;
