import { randomBytes, timingSafeEqual } from "node:crypto";
import { audit, hash, HOUR, reserve, transaction, type Store } from "./db";
import { HttpError } from "./http";

const cookie = "portfolio_admin";
const duration = HOUR;
export const adminHost = "127.0.0.1:43871";

export function enabled(headers: Headers) {
  const password = process.env.ADMIN_PASSWORD;
  return (
    headers.get("host") === adminHost &&
    Boolean(
      password &&
      password.length >= 20 &&
      password.length <= 256 &&
      new Set(password).size >= 9,
    )
  );
}

function equal(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
function sessionKey(store: Store, token: string) {
  return hash(
    store.secret,
    "sessao",
    process.env.ADMIN_PASSWORD + "\0" + token,
  );
}

function sessionCookie(token: string) {
  return (
    cookie +
    "=" +
    token +
    "; Path=/portifolio; HttpOnly; SameSite=Strict; Secure; Max-Age=" +
    (token ? duration / 1000 : 0)
  );
}

export function login(store: Store, password: unknown, now = Date.now()) {
  const { db, secret } = store;
  return transaction(db, () => {
    db.prepare("DELETE FROM sessoes WHERE expira<=?").run(now);
    if (!reserve(db, "login", 5, HOUR / 4, now))
      throw new HttpError(429, "Aguarde 15 minutos antes de tentar novamente.");
    if (
      !process.env.ADMIN_PASSWORD ||
      typeof password !== "string" ||
      !equal(
        hash(secret, "admin", password),
        hash(secret, "admin", process.env.ADMIN_PASSWORD),
      )
    ) {
      audit(db, now, "acesso_negado");
      return null;
    }
    const token = randomBytes(32).toString("base64url");
    db.prepare("DELETE FROM limites WHERE escopo='login'").run();
    db.prepare("INSERT INTO sessoes VALUES(?,?)").run(
      sessionKey(store, token),
      now + duration,
    );
    audit(db, now, "login");
    return sessionCookie(token);
  });
}

export function session(store: Store, headers: Headers, now = Date.now()) {
  if (!enabled(headers)) return null;
  const token = headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((part) => part.startsWith(cookie + "="))
    ?.slice(cookie.length + 1);
  if (!token || !/^[a-zA-Z0-9_-]{43}$/.test(token)) return null;
  const key = sessionKey(store, token);
  const record = store.db
    .prepare("SELECT expira FROM sessoes WHERE chave=? AND expira>?")
    .get(key, now);
  if (!record) return null;
  return {
    key,
    expires: Number(record.expira),
    csrf: hash(store.secret, "csrf", token),
  };
}

export function authorize(store: Store, headers: Headers, now = Date.now()) {
  const auth = session(store, headers, now);
  if (!auth) throw new HttpError(401, "Sessão encerrada. Entre novamente.");
  if (!equal(auth.csrf, headers.get("x-csrf-token") || ""))
    throw new HttpError(403, "Recarregue o painel e tente novamente.");
  return auth;
}

export function logout(store: Store, key: string, now = Date.now()) {
  transaction(store.db, () => {
    store.db.prepare("DELETE FROM sessoes WHERE chave=?").run(key);
    audit(store.db, now, "logout");
  });
  return sessionCookie("");
}
