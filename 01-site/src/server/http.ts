import { isIP } from "node:net";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const privateHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
};

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: privateHeaders });
}

export async function safe(fn: () => Response | Promise<Response>) {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof HttpError)
      return json({ ok: false, mensagem: e.message }, e.status);
    return json(
      {
        ok: false,
        mensagem: "Serviço indisponível. Tente novamente mais tarde.",
      },
      503,
    );
  }
}

export function clientIp(request: Request) {
  if (process.env.TRUST_CADDY !== "1") return "local";
  const ip = request.headers.get("x-real-ip") || "";
  if (!isIP(ip)) throw new HttpError(403, "Origem não identificada.");
  return ip;
}

export function checkOrigin(headers: Headers, admin = false) {
  const host = headers.get("host");
  const origin = headers.get("origin");
  const site = headers.get("sec-fetch-site");
  const expected = admin
    ? "http://127.0.0.1:43871"
    : process.env.PORTFOLIO_ORIGIN || "https://www.4dtech.com.br";
  const local =
    !admin &&
    !process.env.PORTFOLIO_ORIGIN &&
    /^(127\.0\.0\.1|localhost)(:\d{1,5})?$/.test(host || "");
  if (
    (site && site !== "same-origin") ||
    !(
      (origin === expected && host === new URL(expected).host) ||
      (local && origin === "http://" + host)
    )
  ) {
    throw new HttpError(403, "Origem não autorizada.");
  }
}

export async function readJson(
  request: Request,
  max = 8192,
  admin = false,
): Promise<Record<string, unknown>> {
  checkOrigin(request.headers, admin);
  if (
    !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(
      request.headers.get("content-type") || "",
    )
  ) {
    throw new HttpError(415, "Envie os dados em JSON.");
  }
  const tooLarge = new HttpError(413, "Pedido muito grande.");
  if (Number(request.headers.get("content-length")) > max) throw tooLarge;
  const reader = request.body?.getReader();
  const bytes = new Uint8Array(max);
  let length = 0;
  if (reader) {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (length + value.length > max) {
        void reader.cancel();
        throw tooLarge;
      }
      bytes.set(value, length);
      length += value.length;
    }
  }
  try {
    const data = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(
        bytes.subarray(0, length),
      ),
    );
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {
    /* resposta uniforme abaixo */
  }
  throw new HttpError(400, "Pedido inválido.");
}
