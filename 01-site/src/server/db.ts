import { randomBytes, createHmac } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { initialSchema } from "../../migrations/001-inicial";

export type Store = { db: DatabaseSync; secret: string };
export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

export function hash(secret: string, purpose: string, value: string) {
  return createHmac("sha256", secret)
    .update(purpose)
    .update("\0")
    .update(value)
    .digest("hex");
}

export function transaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const value = fn();
    db.exec("COMMIT");
    return value;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function openStore(file: string, secret: string): Store {
  if (secret.length < 32) throw new Error("Configure PORTFOLIO_SECRET.");
  const db = new DatabaseSync(file);
  try {
    db.exec(
      "PRAGMA busy_timeout = 4000; PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA secure_delete = ON;",
    );
    transaction(db, () => {
      const version = db.prepare("PRAGMA user_version").get()?.user_version;
      const fingerprint = hash(secret, "banco", "portifolio");
      if (version === 0) {
        db.exec(initialSchema + "PRAGMA user_version = 1;");
        db.prepare("INSERT INTO integridade VALUES (?)").run(fingerprint);
      } else if (version !== 1)
        throw new Error("Versão do banco incompatível.");
      if (
        !db.prepare("SELECT 1 FROM integridade WHERE chave=?").get(fingerprint)
      ) {
        throw new Error("A chave não corresponde ao banco.");
      }
    });
    return { db, secret };
  } catch (err) {
    db.close();
    throw err;
  }
}

export function databasePath() {
  return resolve(process.env.PORTFOLIO_DB || ".local/portfolio.sqlite");
}

let shared: Store | undefined;

export function database() {
  if (!shared) {
    const file = databasePath();
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
    let secret = process.env.PORTFOLIO_SECRET;
    if (!secret) {
      const key = file + ".key";
      if (!existsSync(key)) {
        if (existsSync(file)) throw new Error("Chave do banco ausente.");
        writeFileSync(key, randomBytes(32).toString("hex"), {
          mode: 0o600,
          flag: "wx",
        });
      }
      secret = readFileSync(key, "utf8").trim();
    }
    shared = openStore(file, secret);
  }
  return shared;
}

// Executar na transação da operação que consome o limite.
export function reserve(
  db: DatabaseSync,
  scope: string,
  limit: number,
  windowMs: number,
  now: number,
  units = 1,
) {
  db.prepare("DELETE FROM limites WHERE expira <= ?").run(now);
  const used = db
    .prepare("SELECT sum(unidades) AS n FROM limites WHERE escopo=?")
    .get(scope)?.n;
  if (Number(used) + units > limit) return false;
  db.prepare("INSERT INTO limites VALUES (?,?,?)").run(
    scope,
    units,
    now + windowMs,
  );
  return true;
}

export function purge(db: DatabaseSync, now: number) {
  db.prepare("DELETE FROM limites WHERE expira <= ?").run(now);
  db.prepare("DELETE FROM sessoes WHERE expira <= ?").run(now);
  db.prepare("DELETE FROM auditoria WHERE quando <= ?").run(now - 90 * DAY);
  db.prepare(
    `DELETE FROM leads WHERE (finalidade='teste' AND criado <= ?)
    OR (finalidade='orcamento' AND atualizado <= ?)`,
  ).run(now - 30 * DAY, now - 90 * DAY);
}

export function suppress(db: DatabaseSync, key: string, now: number) {
  db.prepare("INSERT OR IGNORE INTO bloqueios VALUES (?,?)").run(key, now);
  db.prepare("UPDATE leads SET etapa='revogado' WHERE phone_key=?").run(key);
  db.prepare(
    `UPDATE tentativas SET estado='bloqueado'
    WHERE estado='reservado' AND lead IN (SELECT id FROM leads WHERE phone_key=?)`,
  ).run(key);
}

export function audit(
  db: DatabaseSync,
  now: number,
  action: string,
  id: number | null = null,
) {
  db.prepare("INSERT INTO auditoria VALUES (?,?,?)").run(now, action, id);
}
