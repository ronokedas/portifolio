"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  LockKeyhole,
  LogOut,
  Search,
  ShieldBan,
  Trash2,
  Inbox,
} from "lucide-react";
import { base } from "@/content/brand";
import type { Contact, View } from "@/server/panel";
import {
  categorias,
  demos,
  etapas,
  estados,
  eventos,
  label,
  origens,
} from "@/server/options";
import s from "./workspace.module.css";

const path = base + "/api/admin";
type Data = Record<string, unknown>;
async function post(data: Data, csrf = "") {
  const response = await fetch(path, {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    if (response.status === 401 && csrf) window.location.reload();
    throw new Error(
      (await response.json()).mensagem || "Não foi possível continuar.",
    );
  }
  return response;
}
function message(error: unknown) {
  return error instanceof Error && !(error instanceof TypeError)
    ? error.message
    : "Não foi possível concluir. Verifique sua conexão.";
}

function Brand() {
  return (
    <img
      src={base + "/marca.svg"}
      width="121"
      height="28"
      alt="4D Tech - Sistemas"
    />
  );
}

export function Login() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const senha = new FormData(event.currentTarget).get("senha");
    setBusy(true);
    setError("");
    try {
      await post({ acao: "entrar", senha });
      window.location.reload();
    } catch (error) {
      setBusy(false);
      setError(message(error));
    }
  }
  return (
    <main className={s.login}>
      <div className={s.card}>
        <div className={s.mast}>
          <Brand />
          <LockKeyhole size={22} aria-hidden />
        </div>
        <form method="post" onSubmit={enter}>
          <p className={s.kicker}>Acesso restrito</p>
          <h1>Painel de contatos</h1>
          <p>Entre pelo túnel privado para consultar os pedidos da 4D Tech.</p>
          <label>
            Senha
            <input
              name="senha"
              type="password"
              autoComplete="current-password"
              required
              maxLength={256}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className={s.primary} disabled={busy}>
            {busy ? "Entrando…" : "Entrar"}
            <ArrowRight size={18} aria-hidden />
          </button>
        </form>
      </div>
    </main>
  );
}

const empty = {
  busca: "",
  de: "",
  ate: "",
  etapa: "",
  origem: "",
  demo: "",
  pagina: 1,
};
type Filter = typeof empty;
const dates = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Belem",
});
function options(labels: Record<string, string>) {
  return Object.entries(labels).map(([value, text]) => (
    <option key={value} value={value}>
      {text}
    </option>
  ));
}
function Filters({
  applied,
  load,
  busy,
}: {
  applied: Filter;
  load: (f: Filter) => void;
  busy: boolean;
}) {
  const [f, set] = useState(applied);
  function field(name: keyof Filter) {
    return {
      value: f[name],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        set({ ...f, [name]: e.target.value }),
    };
  }
  return (
    <form
      className={s.filters}
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        load({ ...f, pagina: 1 });
      }}
    >
      <label>
        Pesquisa
        <input
          type="search"
          placeholder="Nome, celular ou #ID"
          maxLength={100}
          {...field("busca")}
        />
      </label>
      <label>
        De
        <input type="date" {...field("de")} />
      </label>
      <label>
        Até
        <input type="date" {...field("ate")} />
      </label>
      <label>
        Origem
        <select {...field("origem")}>
          <option value="">Todas</option>
          {options(origens)}
        </select>
      </label>
      <label>
        Demo
        <select {...field("demo")}>
          <option value="">Todas</option>
          {options(demos)}
        </select>
      </label>
      <label>
        Etapa
        <select {...field("etapa")}>
          <option value="">Todas</option>
          {options(etapas)}
        </select>
      </label>
      <button className={s.primary} disabled={busy}>
        <Search aria-hidden size={17} />
        Filtrar
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          set(empty);
          load(empty);
        }}
      >
        Limpar
      </button>
    </form>
  );
}

function attempt(state: string, code: number | null, ms: number | null) {
  return (
    label(estados, state) +
    (code ? " · HTTP " + code : "") +
    (ms == null ? "" : " · " + ms + " ms")
  );
}
function LeadRow({
  row,
  busy,
  change,
  expand,
}: {
  row: Contact;
  busy: boolean;
  change: (d: Data) => void;
  expand: boolean;
}) {
  const quote = row.finalidade === "orcamento";
  const blocked = row.etapa === "revogado";
  const pending =
    row.teste && ["reservado", "enviando", "desconhecido"].includes(row.teste);
  const name = row.nome || "Sem nome";
  const p = row.telefone.slice(2);
  const number = "(" + p.slice(0, 2) + ") " + p.slice(2, 7) + "-" + p.slice(7);
  function act(acao: string, question: string) {
    if (window.confirm(question)) change({ acao, id: row.id, confirmar: true });
  }
  return (
    <details className={s.item} open={expand || undefined}>
      <summary>
        <span className={s.person}>
          <strong>{name}</strong>
          <small>{number}</small>
        </span>
        <span>
          <strong>{quote ? "Orçamento" : "Teste único"}</strong>
          <small>
            {quote ? label(categorias, row.categoria) : label(demos, row.demo)}
          </small>
        </span>
        <span>
          {label(origens, row.origem)}
          <small>
            #{row.id} · {dates.format(row.criado)}
          </small>
        </span>
        <span className={s.tag} data-stage={row.etapa}>
          {label(etapas, row.etapa)}
        </span>
        <ChevronDown aria-hidden size={18} />
      </summary>
      <section aria-label={"Pedido " + row.id}>
        <div className={s.detail}>
          <div>
            <h3>{quote ? "Necessidade" : "Autorização"}</h3>
            {quote && <p className={s.need}>{row.necessidade}</p>}
            <p>
              {blocked
                ? "Retorno e testes bloqueados."
                : quote
                  ? "Solicitou retorno sobre este orçamento."
                  : "Autorizou uma mensagem de teste. Sem permissão para abordagem comercial."}
            </p>
            <small>
              Consentimento v{row.versao} · {dates.format(row.criado)} · Demo{" "}
              {label(demos, row.demo)}
            </small>
          </div>
          <div>
            <h3>Histórico</h3>
            {row.teste && (
              <p>
                {quote ? "Confirmação ao cliente" : "Teste"} ·{" "}
                {attempt(row.teste, row.codigoTeste, row.duracaoTeste)}
              </p>
            )}
            <p>
              Aviso interno ·{" "}
              {attempt(row.aviso, row.codigoAviso, row.duracaoAviso)}
            </p>
            {row.recebido && (
              <p>Conversa recebida · {dates.format(row.recebido)}</p>
            )}
            {row.qualificado && (
              <p>Qualificado · {dates.format(row.qualificado)}</p>
            )}
            <small>Atualizado em {dates.format(row.atualizado)}</small>
          </div>
        </div>
        <div className={s.actions}>
          {!blocked && (
            <form
              key={row.etapa}
              onSubmit={(e) => {
                e.preventDefault();
                change({
                  acao: "etapa",
                  id: row.id,
                  etapa: new FormData(e.currentTarget).get("etapa"),
                });
              }}
            >
              <select
                name="etapa"
                aria-label="Etapa do contato"
                defaultValue={row.etapa}
              >
                {options(
                  Object.fromEntries(
                    Object.entries(etapas).filter(
                      ([value]) => value !== "revogado",
                    ),
                  ),
                )}
              </select>
              <button className={s.primary} disabled={busy}>
                <Check size={16} aria-hidden />
                Salvar etapa
              </button>
            </form>
          )}
          {pending && !blocked && (
            <button
              disabled={busy}
              onClick={() =>
                act(
                  "conciliar",
                  "Você verificou o resultado no serviço? A conferência libera novos pedidos após o intervalo, sem reenviar esta mensagem.",
                )
              }
            >
              Confirmar conferência
            </button>
          )}
          {!blocked && (
            <button
              disabled={busy}
              onClick={() =>
                act(
                  "bloquear",
                  "Bloquear todos os testes e retornos deste número?",
                )
              }
            >
              <ShieldBan size={16} aria-hidden />
              Bloquear
            </button>
          )}
          <button
            className={s.danger}
            disabled={busy}
            onClick={() =>
              act(
                "excluir",
                "Excluir os dados do pedido #" +
                  row.id +
                  " de forma permanente? Bloqueios serão mantidos." +
                  (pending
                    ? " Este envio incerto também vai bloquear o número."
                    : ""),
              )
            }
          >
            <Trash2 size={16} aria-hidden />
            Excluir
          </button>
        </div>
      </section>
    </details>
  );
}

export function Dashboard({
  initial,
  csrf,
  expires,
  active,
}: {
  initial: View;
  csrf: string;
  expires: number;
  active: boolean;
}) {
  const [view, setView] = useState(initial);
  const [filter, setFilter] = useState(empty);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function check() {
      if (Date.now() >= expires) window.location.reload();
    }
    const timeout = setTimeout(check, Math.max(1, expires - Date.now() + 100));
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", restore);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener("pageshow", restore);
      document.removeEventListener("visibilitychange", check);
    };
  }, [expires]);

  useEffect(() => {
    if (!/^#\d+$/.test(window.location.hash)) return;
    const f = { ...empty, busca: window.location.hash };
    let cancelled = false;
    post({ acao: "listar", filtro: f }, csrf)
      .then((r) => r.json())
      .then((result) => {
        if (!cancelled) {
          setView(result);
          setFilter(f);
        }
      })
      .catch((error) => {
        if (!cancelled) setStatus(message(error));
      });
    return () => {
      cancelled = true;
    };
  }, [csrf]);

  async function run(fn: () => Promise<string>) {
    if (busy) return;
    setBusy(true);
    setStatus("");
    try {
      setStatus(await fn());
    } catch (error) {
      setStatus(message(error));
    } finally {
      setBusy(false);
    }
  }
  async function load(f: Filter) {
    const r: View = await (
      await post({ acao: "listar", filtro: f }, csrf)
    ).json();
    setView(r);
    setFilter({ ...f, pagina: r.page });
    if (location.hash) history.replaceState(null, "", location.pathname);
    return r.total === 1
      ? "1 pedido encontrado."
      : r.total + " pedidos encontrados.";
  }
  function change(data: Data) {
    void run(async () => {
      await post(data, csrf);
      await load(filter);
      return "Alteração salva.";
    });
  }
  function download() {
    if (
      !window.confirm(
        "Exportar os pedidos filtrados? Guarde o arquivo em local privado e apague após o uso.",
      )
    )
      return;
    void run(async () => {
      const response = await post({ acao: "exportar", filtro: filter }, csrf);
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "contatos-4d.csv";
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return "Download do CSV iniciado.";
    });
  }
  function leave() {
    void run(async () => {
      await post({ acao: "sair" }, csrf);
      window.location.reload();
      return "Sessão encerrada.";
    });
  }
  return (
    <main className={s.page}>
      <header>
        <div className={s.wrap}>
          <Brand />
          <span>
            <LockKeyhole size={15} aria-hidden />
            Área privada
          </span>
          <button disabled={busy} onClick={leave}>
            Sair <LogOut aria-hidden size={16} />
          </button>
        </div>
      </header>
      <div className={s.wrap}>
        <div className={s.title}>
          <div>
            <p className={s.kicker}>Atendimento</p>
            <h1>Painel de contatos</h1>
          </div>
          <p className={s.indicator} data-active={active}>
            Envio automático {active ? "ativo" : "desligado"}
          </p>
        </div>
        <Filters
          key={JSON.stringify(filter)}
          applied={filter}
          busy={busy}
          load={(f) => void run(() => load(f))}
        />
        <section className={s.metrics} aria-label="Indicadores">
          {Object.entries(eventos).map(([key, title]) => (
            <div key={key}>
              <strong>
                {(view.metrics[key] || 0).toLocaleString("pt-BR")}
              </strong>
              <span>{title}</span>
            </div>
          ))}
        </section>
        <p className={s.note}>
          Os indicadores seguem o período, a origem e a demo. Pesquisa e etapa
          filtram apenas os pedidos. Horário de Belém.
        </p>
        <div className={s.heading}>
          <h2>
            Pedidos <small>{view.total}</small>
          </h2>
          <span role="status">{busy ? "Aguarde…" : status}</span>
          <button onClick={download} disabled={busy || view.total === 0}>
            <Download aria-hidden size={16} />
            Exportar CSV
          </button>
        </div>
        <div className={s.rows}>
          {!view.total && (
            <div className={s.blank}>
              <Inbox size={32} aria-hidden />
              <strong>Nenhum pedido encontrado</strong>
              <span>Novos testes e orçamentos aparecerão aqui.</span>
            </div>
          )}
          {view.rows.map((row) => (
            <LeadRow
              row={row}
              key={row.id}
              change={change}
              busy={busy}
              expand={filter.busca === "#" + row.id}
            />
          ))}
        </div>
        {view.total > 15 && (
          <nav aria-label="Páginas dos pedidos" className={s.pagination}>
            <button
              disabled={busy || view.page <= 1}
              onClick={() =>
                void run(() => load({ ...filter, pagina: view.page - 1 }))
              }
            >
              <ChevronLeft aria-hidden size={16} />
              Anterior
            </button>
            <span>
              {view.page} / {Math.ceil(view.total / 15)}
            </span>
            <button
              disabled={busy || view.page * 15 >= view.total}
              onClick={() =>
                void run(() => load({ ...filter, pagina: view.page + 1 }))
              }
            >
              Próxima
              <ChevronRight aria-hidden size={16} />
            </button>
          </nav>
        )}
      </div>
    </main>
  );
}
