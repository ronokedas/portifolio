"use client";
import { useRef, useState } from "react";
import {
  BadgeCheck,
  Camera,
  ChevronRight,
  FileCheck2,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { base } from "@/content/brand";
import {
  Bars,
  Modal,
  ModuleNav,
  Stats,
  money,
  useDemo,
  useDemoState,
} from "@/demos/shared";
import {
  change,
  seed,
  sites,
  services,
  visible,
  pending,
  tasks,
  billed,
  steps,
  validate,
  needRole,
  type Action,
  type Inspection,
} from "./rules";
import { dateLabel, dayAt } from "./time";
import { Directory, Timeline, Scan, Evidence } from "./widgets";
import ui from "./operations.module.css";

const modules: Record<string, string[]> = {
  Administrador: ["Vistorias", "Certificados", "Financeiro", "Treinamento"],
  Técnico: ["Vistorias", "Treinamento"],
  Financeiro: ["Financeiro", "Certificados"],
  Cliente: ["Vistorias", "Certificados"],
};
type Popup = "create" | "edit" | "delete" | "cancel" | "book";

function Training() {
  return (
    <div className="demo-grid">
      <section className="demo-card demo-stack">
        <span className={ui.stamp}>Treinamento · 01</span>
        <h2>Identifique o equipamento</h2>
        <Evidence />
        <p>
          Confira o local, a etiqueta e a ordem de serviço. Na visita simulada,
          use “Anexar foto de exemplo” para registrar a identificação sem abrir
          a câmera.
        </p>
      </section>
      <section className="demo-card demo-stack">
        <span className={ui.stamp}>Treinamento · 02</span>
        <h2>Revise o laudo</h2>
        <div className="demo-row">
          <FileCheck2 aria-hidden size={42} />
          <ChevronRight />
          <ShieldCheck aria-hidden size={42} />
          <ChevronRight />
          <BadgeCheck aria-hidden size={42} />
        </div>
        <p>
          O técnico confere os três itens. Só o administrador aprova o laudo
          completo. O financeiro registra a baixa e o administrador libera a
          entrega.
        </p>
        <p className="demo-muted">
          Exercício sobre o sistema. Não habilita para trabalhos técnicos.
        </p>
      </section>
    </div>
  );
}

function Certificate({ row }: { row: Inspection }) {
  return (
    <div className={ui.document}>
      <BadgeCheck size={38} color="#0761a7" aria-hidden />
      <span className={ui.stamp}>Demonstração sem validade</span>
      <strong>Certificado de vistoria</strong>
      <p>
        {row.site} · {services[row.service].name}
      </p>
      <p>
        OS {row.id} · {dateLabel(row.date)}
      </p>
      <Scan path={"/validar/" + row.code} label="Consultar certificado" />
      <small>
        {row.code === "DEMO-01"
          ? "Cenário fixo DEMO-01 · versão 1. O QR abre o exemplo em outro aparelho."
          : "O QR confirma apenas a emissão de exemplo por 1 hora. Nenhum dado da OS é compartilhado."}
      </small>
    </div>
  );
}

export default function Vistoria({ role }: { role: string }) {
  const { toast, setRole, complete } = useDemo();
  const [state, save] = useDemoState(() => seed());
  const [date] = useState(() => dayAt(Date.now()));
  const [tab, selectTab] = useState("");
  const [selection, pick] = useState(101);
  const [popup, open] = useState<Popup>();
  const [error, fail] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const detail = useRef<HTMLElement>(null);
  const items = modules[role],
    active = items.includes(tab) ? tab : items[0];
  const owner = role === "Cliente",
    admin = role === "Administrador",
    field = role === "Técnico";
  const all = state.rows.filter((r) => visible(r, role, state.account));
  const ledger = all.filter(billed);
  const list =
    active === "Financeiro"
      ? ledger
      : active === "Certificados"
        ? ledger.filter((r) => !owner || r.stage === "Entregue")
        : all;
  const row = list.find((r) => r.id === selection) ?? list[0];
  const amount = (paid: boolean) =>
    ledger
      .filter((r) => (r.stage !== "Aprovada") === paid)
      .reduce((sum, r) => sum + services[r.service].price, 0);
  const show = (value?: Popup) => {
    fail("");
    open(value);
  };
  const choose = (id: number) => {
    fail("");
    pick(id);
    detail.current?.focus({ preventScroll: true });
    if (window.matchMedia("(max-width:1120px)").matches)
      detail.current?.scrollIntoView({ block: "start" });
  };
  const run = async (action: Action) => {
    if (lock.current) return;
    try {
      fail("");
      validate(row, role, action, Date.now(), state.account);
      if (action.type === "approve" && row.id !== 101) {
        lock.current = true;
        setBusy(true);
        const response = await fetch(base + "/api/certificado", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok)
          throw new Error(
            response.status === 429
              ? "Limite de emissões atingido. Tente mais tarde."
              : "Não foi possível emitir o QR. Tente novamente.",
          );
        const data = await response.json();
        if (typeof data.codigo !== "string")
          throw new Error("Erro na emissão. Tente novamente.");
        action = { ...action, code: data.codigo };
      }
      const updated = change(state, row?.id ?? 0, role, action, Date.now());
      save(updated);
      open(undefined);
      if (action.type === "create") {
        selectTab("Vistorias");
        requestAnimationFrame(() => choose(state.next));
      }
      if (action.type === "approve") {
        complete();
        toast("Laudo aprovado. Certificado emitido e cobrança gerada.");
      } else
        toast(
          action.type === "delete"
            ? "Proposta excluída."
            : (updated.rows
                .find(
                  (r) =>
                    r.id === (action.type === "create" ? state.next : row.id),
                )
                ?.log.at(-1)?.text ?? "Vistoria atualizada."),
        );
    } catch (e) {
      const message =
        e instanceof Error &&
        !(e instanceof TypeError) &&
        !(e instanceof DOMException)
          ? e.message
          : "Falha de conexão. Sua vistoria foi mantida. Tente novamente.";
      fail(message);
      if (!popup) toast(message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  function next(action: Action, label: string) {
    const target = needRole(action);
    return (
      <div className={ui.buttons}>
        <button
          className="demo-btn primary"
          disabled={busy}
          onClick={() => run(action)}
        >
          {busy ? "Emitindo…" : label}
        </button>
        {target !== role && (
          <button
            className="demo-btn"
            disabled={busy}
            onClick={() => {
              if (target === "Cliente") save({ ...state, account: row.site });
              fail("");
              pick(row.id);
              selectTab(target === "Financeiro" ? "Financeiro" : "Vistorias");
              setRole(target);
            }}
          >
            Trocar para {target}
          </button>
        )}
      </div>
    );
  }
  const isLedger = active === "Financeiro",
    isDocs = active === "Certificados";
  return (
    <div className="demo-stack">
      <ModuleNav
        items={items}
        active={active}
        onChange={(value) => {
          fail("");
          selectTab(value);
        }}
      />
      {owner && (
        <label>
          Cliente de exemplo
          <select
            value={state.account ?? sites[0]}
            onChange={(e) => {
              save({ ...state, account: e.target.value });
              fail("");
            }}
          >
            {sites.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      )}
      {active === "Treinamento" ? (
        <Training />
      ) : (
        <>
          <Stats
            items={
              isLedger
                ? [
                    { label: "Cobranças", value: ledger.length },
                    { label: "A receber", value: money(amount(false)) },
                    { label: "Recebido", value: money(amount(true)) },
                  ]
                : [
                    { label: "Vistorias", value: all.length },
                    {
                      label: "Agendadas",
                      value: all.filter((r) => r.stage === "Agendada").length,
                      hint:
                        all.filter(
                          (r) => r.stage === "Agendada" && r.date < date,
                        ).length + " em atraso",
                    },
                    {
                      label: owner ? "Entregues" : "Laudos aprovados",
                      value: owner
                        ? ledger.filter((r) => r.stage === "Entregue").length
                        : ledger.length,
                    },
                  ]
            }
          />
          <div className={ui.pane}>
            <div className="demo-stack">
              <section
                ref={detail}
                tabIndex={-1}
                className="demo-card demo-stack"
                style={{ scrollMarginTop: 140 }}
                aria-label="Detalhes da vistoria"
              >
                {!row ? (
                  <div className="demo-stack">
                    <h2>{active}</h2>
                    <p className="demo-empty">
                      {isLedger
                        ? "A cobrança aparece aqui após a aprovação do laudo."
                        : isDocs
                          ? "Nenhum certificado disponível neste perfil."
                          : "Nenhuma vistoria para este cliente."}
                    </p>
                    {!owner && (
                      <button
                        className="demo-btn"
                        onClick={() => {
                          selectTab("Vistorias");
                          setRole("Administrador");
                        }}
                      >
                        Ver vistorias como Administrador
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="demo-row">
                      <span className={ui.stamp}>
                        {["Proposta", "Aceita"].includes(row.stage)
                          ? "Proposta"
                          : "OS"}{" "}
                        {row.id} · {services[row.service].name}
                      </span>
                      <span className="demo-badge">{row.stage}</span>
                    </div>
                    <h2>{row.site}</h2>
                    <div className="demo-row">
                      {row.date && (
                        <span className="demo-muted">
                          Visita em {dateLabel(row.date)}
                        </span>
                      )}
                      {!field && (
                        <strong>{money(services[row.service].price)}</strong>
                      )}
                    </div>
                    {row.stage !== "Cancelada" && (
                      <div className={ui.meter} aria-hidden>
                        {steps.slice(0, -1).map((s, i) => (
                          <span
                            key={s}
                            data-done={i <= steps.indexOf(row.stage)}
                          />
                        ))}
                      </div>
                    )}
                    {row.stage === "Proposta" && (
                      <>
                        <span className={ui.stamp}>
                          Demonstração sem validade
                        </span>
                        {next({ type: "accept" }, "Aceitar proposta")}
                        {admin && (
                          <div className={ui.buttons}>
                            <button
                              className="demo-btn"
                              onClick={() => show("edit")}
                            >
                              Editar proposta
                            </button>
                            <button
                              className="demo-btn danger"
                              onClick={() => show("delete")}
                            >
                              Excluir proposta
                            </button>
                          </div>
                        )}
                      </>
                    )}
                    {row.stage === "Aceita" &&
                      (admin ? (
                        next({ type: "open" }, "Abrir OS")
                      ) : (
                        <p>Proposta aceita. A equipe pode abrir a OS.</p>
                      ))}
                    {row.stage === "OS aberta" && (
                      <p>Ordem aberta. Falta marcar a visita.</p>
                    )}
                    {row.stage === "Agendada" && !owner && (
                      <>
                        <div className={ui.panel}>
                          <div className="demo-row">
                            <h3>Checklist da visita</h3>
                            <strong>{4 - pending(row)}/4</strong>
                          </div>
                          {tasks.map((task, index) => (
                            <label key={task}>
                              <input
                                type="checkbox"
                                disabled={busy}
                                checked={row.checks[index]}
                                onChange={() => run({ type: "toggle", index })}
                              />
                              {task}
                            </label>
                          ))}
                          {row.photo ? (
                            <Evidence />
                          ) : (
                            <button
                              className="demo-btn"
                              onClick={() => run({ type: "photo" })}
                            >
                              <Camera size={17} aria-hidden /> Anexar foto de
                              exemplo
                            </button>
                          )}
                        </div>
                        {next(
                          { type: "approve" },
                          "Aprovar e emitir certificado",
                        )}
                      </>
                    )}
                    {admin &&
                      ["OS aberta", "Agendada", "Aceita"].includes(
                        row.stage,
                      ) && (
                        <div className={ui.buttons}>
                          {row.stage !== "Aceita" && (
                            <button
                              className="demo-btn"
                              disabled={busy}
                              onClick={() => show("book")}
                            >
                              {row.date ? "Reagendar" : "Agendar visita"}
                            </button>
                          )}
                          <button
                            className="demo-btn danger"
                            disabled={busy}
                            onClick={() => show("cancel")}
                          >
                            Cancelar vistoria
                          </button>
                        </div>
                      )}
                    {billed(row) && !field && (
                      <>
                        <p className={ui.panel}>
                          {row.stage === "Aprovada"
                            ? "Cobrança em aberto"
                            : row.stage === "Paga"
                              ? "Pagamento registrado · entrega pendente"
                              : "Pagamento registrado · certificado entregue"}
                        </p>
                        {row.stage === "Aprovada" &&
                          !owner &&
                          next({ type: "pay" }, "Registrar pagamento")}
                        {row.stage === "Paga" &&
                          !owner &&
                          next({ type: "deliver" }, "Entregar certificado")}
                        {(!owner || row.stage === "Entregue") && (
                          <Certificate row={row} />
                        )}
                      </>
                    )}
                    {error && !popup && (
                      <p className={ui.notice} role="alert">
                        {error}
                      </p>
                    )}
                  </>
                )}
              </section>
              {row && <Timeline key={row.id} events={row.log} />}
            </div>
            <div className="demo-stack">
              <Directory
                key={role + active + (state.account ?? "")}
                name="vistoria"
                current={row?.id}
                rows={list.map((r) => ({
                  id: r.id,
                  label: r.site,
                  detail:
                    "#" +
                    r.id +
                    " · " +
                    services[r.service].name +
                    (r.date ? " · " + dateLabel(r.date) : ""),
                  stage:
                    r.stage === "Agendada" && r.date < date
                      ? "Em atraso"
                      : r.stage,
                }))}
                onPick={choose}
                extra={
                  admin && active === "Vistorias" ? (
                    <button
                      className="demo-btn primary"
                      onClick={() => show("create")}
                    >
                      <Plus size={16} aria-hidden />
                      Nova proposta
                    </button>
                  ) : null
                }
              />
              {!!list.length && (
                <section className="demo-card demo-stack">
                  <h3>Situação das vistorias</h3>
                  <Bars
                    items={steps
                      .map((s) => ({
                        label: s,
                        value: list.filter((r) => r.stage === s).length,
                      }))
                      .filter((s) => s.value)}
                  />
                </section>
              )}
            </div>
          </div>
        </>
      )}
      {popup && (
        <Modal
          title={
            {
              create: "Nova proposta",
              edit: "Editar proposta",
              delete: "Excluir proposta",
              cancel: "Cancelar vistoria",
              book: row?.date ? "Reagendar visita" : "Agendar visita",
            }[popup]
          }
          onClose={() => show()}
        >
          <form
            className="demo-stack"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              if (popup === "create" || popup === "edit")
                void run({
                  type: popup,
                  site: String(data.get("site")),
                  service: Number(data.get("service")),
                });
              else if (popup === "book")
                void run({ type: popup, day: String(data.get("day")) });
              else void run({ type: popup });
            }}
          >
            {popup === "create" || popup === "edit" ? (
              <>
                <label>
                  Cliente de exemplo
                  <select
                    name="site"
                    defaultValue={popup === "edit" ? row.site : sites[0]}
                  >
                    {sites.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Serviço
                  <select
                    name="service"
                    defaultValue={popup === "edit" ? row.service : 0}
                  >
                    {services.map((s, i) => (
                      <option value={i} key={s.name}>
                        {s.name} · {money(s.price)}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : popup === "book" ? (
              <label>
                Data da visita
                <input
                  name="day"
                  type="date"
                  min={date}
                  defaultValue={row.date > date ? row.date : date}
                  required
                />
              </label>
            ) : (
              <p>
                {popup === "delete"
                  ? "Excluir a proposta de"
                  : "Cancelar a vistoria de"}{" "}
                {row.site} (#
                {row.id})?{" "}
                {popup === "cancel" && "O histórico será preservado."}
              </p>
            )}
            {error && (
              <p role="alert" className={ui.notice}>
                {error}
              </p>
            )}
            <div className={ui.buttons}>
              <button
                className={
                  "demo-btn " +
                  (["delete", "cancel"].includes(popup) ? "danger" : "primary")
                }
              >
                {
                  {
                    create: "Salvar proposta",
                    edit: "Salvar alterações",
                    delete: "Confirmar exclusão",
                    cancel: "Confirmar cancelamento",
                    book: "Salvar agendamento",
                  }[popup]
                }
              </button>
              <button type="button" className="demo-btn" onClick={() => show()}>
                Voltar
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
