import { audit, DAY, purge, suppress, transaction, type Store } from "./db";
import { HttpError, privateHeaders } from "./http";
import { metric } from "./leads";
import { demos, etapas, origens } from "./options";
import { fields, requireValid, type Body } from "./validation";

export type Contact = {
  id: number;
  nome: string;
  telefone: string;
  finalidade: "teste" | "orcamento";
  versao: string;
  origem: string;
  demo: string;
  categoria: string;
  necessidade: string;
  etapa: string;
  criado: number;
  atualizado: number;
  recebido: number | null;
  qualificado: number | null;
  teste: string | null;
  aviso: string;
  codigoTeste: number | null;
  codigoAviso: number | null;
  duracaoTeste: number | null;
  duracaoAviso: number | null;
};
export type View = {
  rows: Contact[];
  total: number;
  page: number;
  metrics: Record<string, number>;
};
const pageSize = 15;

function period(v: unknown, start: boolean) {
  if (v === undefined || v === "") return start ? 0 : 8_640_000_000_000_000;
  requireValid(typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v));
  const time = Date.parse(v + "T00:00:00-03:00");
  requireValid(
    Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === v,
  );
  return start ? time : time + DAY;
}

function filter(body: unknown) {
  requireValid(body && typeof body === "object" && !Array.isArray(body));
  const data = body as Body;
  fields(data, ["busca", "origem", "demo", "etapa", "de", "ate", "pagina"]);
  const {
    busca = "",
    origem = "",
    demo = "",
    etapa = "",
    de = "",
    ate = "",
    pagina = 1,
  } = data;
  requireValid(
    typeof origem === "string" && (!origem || Object.hasOwn(origens, origem)),
  );
  requireValid(
    typeof demo === "string" && (!demo || Object.hasOwn(demos, demo)),
  );
  requireValid(
    typeof etapa === "string" && (!etapa || Object.hasOwn(etapas, etapa)),
  );
  requireValid(typeof busca === "string" && busca.length <= 100);
  requireValid(
    typeof pagina === "number" &&
      Number.isSafeInteger(pagina) &&
      pagina >= 1 &&
      pagina <= 1e6,
  );
  const start = period(de, true),
    end = period(ate, false);
  requireValid(start < end, "Confira o intervalo de datas.");
  const query = busca.trim();
  const digits = query.replace(/\D/g, "");
  const number = digits && /^[\d\s()\-+]+$/.test(query) ? digits : "x";
  const id = /^#\d+$/.test(query) ? Number(query.slice(1)) : 0;
  return {
    args: [
      start,
      end,
      origem,
      origem,
      demo,
      demo,
      etapa,
      etapa,
      query,
      query,
      number,
      id,
    ],
    counts: [
      String(de) || "0000",
      String(ate) || "9999",
      origem,
      origem,
      demo,
      demo,
    ],
    pagina,
  };
}

const where = ` WHERE l.criado>=? AND l.criado<? AND (?='' OR l.origem=?)
  AND (?='' OR l.demo=?) AND (?='' OR l.etapa=?)
  AND (?='' OR instr(lower(l.nome),lower(?)) OR instr(l.telefone,?) OR l.id=?)`;
const contacts =
  `SELECT l.id,l.nome,l.telefone,l.finalidade,l.versao,l.origem,l.demo,l.categoria,
  l.necessidade,l.etapa,l.criado,l.atualizado,l.recebido,l.qualificado,
  t.estado AS teste, a.estado AS aviso,t.codigo AS codigoTeste,a.codigo AS codigoAviso,
  t.duracao AS duracaoTeste, a.duracao AS duracaoAviso
  FROM leads l LEFT JOIN tentativas t ON l.id=t.lead AND t.tipo='teste'
  JOIN tentativas a ON l.id=a.lead AND a.tipo='aviso'` +
  where +
  " ORDER BY l.id DESC";

export function list(store: Store, data: unknown, now = Date.now()): View {
  const { db } = store;
  const { args, counts, pagina } = filter(data);
  return transaction(db, () => {
    purge(db, now);
    const total = Number(
      db.prepare("SELECT COUNT(*) AS n FROM leads l" + where).get(...args)?.n,
    );
    const page = Math.min(pagina, Math.ceil(total / pageSize) || 1);
    const rows = db
      .prepare(contacts + " LIMIT ? OFFSET ?")
      .all(...args, pageSize, (page - 1) * pageSize) as Contact[];
    const grouped = db
      .prepare(
        `SELECT evento,SUM(total) AS n FROM metricas
      WHERE dia BETWEEN ? AND ? AND (?='' OR origem=?) AND (?='' OR demo=?) GROUP BY evento`,
      )
      .all(...counts);
    return {
      // SQLite returns rows with a null prototype. React needs ordinary objects.
      rows: rows.map((row) => ({ ...row })),
      total,
      page,
      metrics: Object.fromEntries(
        grouped.map((row) => [row.evento, Number(row.n)]),
      ),
    };
  });
}

export function csvCell(value: unknown) {
  let clean = String(value ?? "").replace(/[\r\n\t]/g, " ");
  if (/^\s*[=+@\-＝＋＠－]/u.test(clean)) clean = "'" + clean;
  return '"' + clean.replaceAll('"', '""') + '"';
}

export function exportContacts(store: Store, data: unknown, now = Date.now()) {
  const { db } = store;
  const { args } = filter(data);
  const output = transaction(db, () => {
    purge(db, now);
    const rows = db.prepare(contacts).iterate(...args);
    const lines = [
      "ID;Nome;Telefone;Finalidade;Autorização;Origem;Demo;Categoria;Necessidade;Etapa;Criado (UTC);Atualizado (UTC);Envio ao solicitante;Aviso",
    ];
    for (const row of rows) {
      lines.push(
        [
          row.id,
          row.nome,
          row.telefone,
          row.finalidade,
          row.versao,
          row.origem,
          row.demo,
          row.categoria,
          row.necessidade,
          row.etapa,
          new Date(Number(row.criado)).toISOString(),
          new Date(Number(row.atualizado)).toISOString(),
          row.teste,
          row.aviso,
        ]
          .map(csvCell)
          .join(";"),
      );
    }
    audit(db, now, "exportacao", lines.length - 1);
    return "\ufeff" + lines.join("\r\n") + "\r\n";
  });
  return new Response(output, {
    headers: {
      ...privateHeaders,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="contatos-4d.csv"',
    },
  });
}

export function change(store: Store, data: Body, now = Date.now()) {
  const { acao, id, etapa } = data;
  const { db } = store;
  requireValid(typeof id === "number" && Number.isSafeInteger(id) && id > 0);
  transaction(db, () => {
    purge(db, now);
    const row = db.prepare("SELECT * FROM leads WHERE id=?").get(id);
    if (!row) throw new HttpError(404, "Pedido não encontrado.");
    const key = String(row.phone_key);
    if (acao === "excluir") {
      requireValid(data.confirmar === true);
      if (
        db
          .prepare(
            "SELECT 1 FROM tentativas WHERE lead=? AND tipo='teste' AND estado IN ('reservado','enviando','desconhecido')",
          )
          .get(id)
      ) {
        suppress(db, key, now);
      }
      db.prepare("DELETE FROM leads WHERE id=?").run(id);
    } else if (acao === "bloquear") {
      requireValid(data.confirmar === true);
      suppress(db, key, now);
    } else if (acao === "conciliar") {
      requireValid(
        data.confirmar === true && now - Number(row.criado) > 60_000,
      );
      const result = db
        .prepare(
          `UPDATE tentativas SET estado='conciliado' WHERE lead=? AND tipo='teste'
        AND estado IN ('desconhecido','enviando','reservado')`,
        )
        .run(id);
      requireValid(result.changes === 1);
    } else if (acao === "etapa") {
      requireValid(
        row.etapa !== "revogado" &&
          typeof etapa === "string" &&
          Object.hasOwn(etapas, etapa) &&
          etapa !== "revogado",
      );
      const received = etapa === "contato" || etapa === "qualificado";
      const qualified = etapa === "qualificado";
      if (received && !row.recebido)
        metric(store, now, "recebido", String(row.origem), String(row.demo));
      if (qualified && !row.qualificado)
        metric(store, now, "qualificado", String(row.origem), String(row.demo));
      db.prepare(
        `UPDATE leads SET etapa=?, atualizado=?, recebido=coalesce(recebido,?),
        qualificado=coalesce(qualificado,?) WHERE id=?`,
      ).run(etapa, now, received ? now : null, qualified ? now : null, id);
    } else throw new HttpError(400, "Ação inválida.");
    audit(db, now, acao === "etapa" ? "etapa_" + etapa : acao, id);
  });
}
