"use client";

import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  CalendarClock,
  Check,
  CircleCheck,
  Clock3,
  LockKeyhole,
  Play,
  Repeat2,
  RotateCcw,
} from "lucide-react";
import { base, track, whatsapp } from "@/content/brand";
import {
  Bars,
  Modal,
  ModuleNav,
  money,
  useDemo,
  useDemoState,
} from "@/demos/shared";
import {
  type Action,
  apply,
  displayDate,
  example,
  status,
  totals,
} from "./rules";
import { type Screen, Pager } from "./controls";
import { Bot, Conversation, Funnel, pipeline } from "./service";
import { Bills, company, FinanceStats } from "./finance";
import ui from "./crm.module.css";

const modules: Record<string, string[]> = {
  Administrador: [
    "Visão geral",
    "Funil de clientes",
    "Conversas",
    "Faturas",
    "Lembretes",
    "Chatbot",
    "Histórico",
  ],
  Financeiro: ["Visão geral", "Faturas", "Lembretes", "Histórico"],
  Atendimento: ["Visão geral", "Funil de clientes", "Conversas"],
  Cliente: ["Minhas faturas", "Conversas"],
};
export default function Billing({ role }: { role: string }) {
  const [data, save] = useDemoState(example);
  const { toast, complete } = useDemo();
  function run(action: Action) {
    const result = apply(data, role, action);
    if (result.error) return result.message;
    save(result.state);
    toast(result.message);
    if (action.type === "pay" && action.id === 101) complete();
    return "";
  }
  return <Workspace key={role} data={data} role={role} run={run} />;
}

function Workspace(props: Omit<Screen, "go">) {
  const { data, role, run } = props;
  const { toast, testActive } = useDemo();
  const items = modules[role];
  const [tab, go] = useState(items[0]);
  const screen: Screen = {
    data,
    role,
    go,
    run: (action) => {
      const error = run(action);
      if (
        error &&
        action.type !== "bill" &&
        action.type !== "remove" &&
        action.type !== "contact"
      )
        toast(error);
      return error;
    },
  };
  return (
    <>
      <ModuleNav items={items} active={tab} onChange={go} />
      <div className="demo-stack" key={tab}>
        {tab === "Visão geral" && <Overview {...screen} />}
        {tab === "Funil de clientes" && <Funnel {...screen} />}
        {tab === "Conversas" && <Conversation {...screen} />}
        {tab === "Chatbot" && <Bot {...screen} />}
        {(tab === "Faturas" ||
          tab === "Minhas faturas" ||
          tab === "Lembretes") && (
          <Bills {...screen} agenda={tab === "Lembretes"} />
        )}
        {tab === "Histórico" && (
          <section className="demo-card demo-stack">
            <h2>Histórico de atividades</h2>
            <Pager
              items={
                role === "Financeiro"
                  ? data.history.filter((h) => h.text.includes("#"))
                  : data.history
              }
            >
              {(e, i) => (
                <div className={ui.entry} key={i}>
                  <span className="demo-muted">
                    {e.time} · {e.by}
                  </span>
                  <strong>{e.text}</strong>
                </div>
              )}
            </Pager>
          </section>
        )}
        <div className={ui.test}>
          <span>As mensagens deste sistema são fictícias.</span>
          {testActive ? (
            <a href={base + "?demo=cobranca#teste"}>
              Testar no meu WhatsApp
              <ArrowUpRight size={15} />
            </a>
          ) : (
            <a
              href={whatsapp(
                "Quero conversar sobre lembretes de cobrança pelo WhatsApp.",
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("conversa", "demo", "cobranca")}
            >
              Falar no WhatsApp
              <ArrowUpRight size={15} />
            </a>
          )}
        </div>
      </div>
    </>
  );
}

function Overview({ data, role, run, go }: Screen) {
  const { setRole } = useDemo();
  const [restricted, show] = useState(false);
  const agent = role === "Atendimento";
  const bill = data.invoices.find((b) => b.id === 101)!;
  const next = data.invoices.find((b) => b.id === bill.next)!;
  const { open, received } = totals(data.invoices);
  const pct = Math.round((received * 100) / (open + received || 1));
  const removed = bill.canceled || bill.paid;
  function submit(action: "pay" | "undo" | "run" | "due") {
    if (agent) show(true);
    else run({ type: action, id: bill.id });
  }
  return (
    <>
      {!agent && <FinanceStats data={data} />}
      <div className={ui.lead}>
        <section className={"demo-card " + ui.bill}>
          <div className="demo-row">
            <span className={ui.initials}>
              {company(data, 1)
                .split(" ")
                .map((s) => s[0])
                .slice(0, 2)
                .join("")}
            </span>
            <div>
              <h2>{company(data, 1)}</h2>
              <p>Mensalidade · Fatura #{bill.id}</p>
            </div>
          </div>
          <div className={ui.balance} aria-live="polite">
            <p>{agent ? "Situação da fatura" : "Saldo da fatura"}</p>
            <strong>
              {agent ? status(bill, data.today) : money(bill.balance)}
            </strong>
            <div className="demo-row">
              <span>
                {bill.paid && <Check size={14} />}
                {status(bill, data.today)}
              </span>
              {displayDate(bill.due)}
            </div>
          </div>
          {!bill.canceled ? (
            <div className="demo-row">
              <button
                className="demo-btn"
                onClick={() => submit(bill.paid ? "undo" : "pay")}
              >
                {agent ? (
                  <LockKeyhole size={16} />
                ) : bill.paid ? (
                  <RotateCcw size={17} />
                ) : (
                  <CircleCheck size={17} />
                )}
                {bill.paid ? "Desfazer" : "Registrar pagamento"}
              </button>
              {!agent && !removed && !bill.sent && (
                <button className={ui.light} onClick={() => submit("due")}>
                  Simular vencimento
                </button>
              )}
            </div>
          ) : (
            <p>Restaure a demonstração para repetir o exercício.</p>
          )}
        </section>
        <section className={"demo-card " + ui.queue}>
          <div className="demo-row">
            <h2>Fila de cobrança</h2>
            <span className="demo-badge">
              <Clock3 size={14} />
              15h · Brasília
            </span>
          </div>
          <div className={ui.steps} aria-live="polite">
            <div>
              <span>
                {removed ? <CircleCheck size={19} /> : <Bell size={19} />}
              </span>
              <div>
                <strong>
                  {removed
                    ? "Lembrete fora da fila"
                    : bill.sent
                      ? "Aviso simulado uma vez"
                      : "Lembrete previsto para as 15h"}
                </strong>
                <p>
                  {bill.paid
                    ? "Motivo: Pago"
                    : bill.canceled
                      ? "Motivo: Fatura cancelada"
                      : bill.sent
                        ? "Sem novo envio para este período."
                        : "Fatura #101 · " + displayDate(bill.due)}
                </p>
              </div>
            </div>
            <div>
              <span>
                <Repeat2 size={19} />
              </span>
              <div>
                <strong>
                  {next.canceled
                    ? "Próximo período cancelado"
                    : next.paid
                      ? "Próximo período pago"
                      : next.sent
                        ? "Próximo aviso processado"
                        : "Próximo período programado"}
                </strong>
                <p>
                  Fatura #{next.id} · {displayDate(next.due)}
                  {!agent && " · " + money(next.amount)}
                </p>
              </div>
            </div>
          </div>
          {agent ? (
            <button className="demo-btn" onClick={() => go("Conversas")}>
              Ver conversas
              <ArrowRight size={16} />
            </button>
          ) : (
            <div className="demo-row">
              {!bill.canceled && (
                <button className="demo-btn" onClick={() => submit("run")}>
                  <Play size={15} />
                  Executar regra
                </button>
              )}
              <button className={ui.jump} onClick={() => go("Lembretes")}>
                Ver agenda
                <ArrowRight size={15} />
              </button>
            </div>
          )}
        </section>
      </div>
      <div className="demo-grid">
        {role !== "Financeiro" && (
          <section className="demo-card demo-stack">
            <div className="demo-row">
              <h2>Funil de clientes</h2>
              <button
                className={ui.jump}
                onClick={() => go("Funil de clientes")}
              >
                Abrir funil
                <ArrowRight size={15} />
              </button>
            </div>
            <Bars items={pipeline(data)} />
          </section>
        )}
        {!agent && (
          <section className="demo-card demo-stack">
            <div className="demo-row">
              <h2>Carteira de cobranças</h2>
              <button className={ui.jump} onClick={() => go("Faturas")}>
                Ver faturas
                <ArrowRight size={15} />
              </button>
            </div>
            <div className={ui.portfolio}>
              <div
                style={{
                  background:
                    "conic-gradient(var(--blue) " + pct + "%, #c9e2ff 0)",
                }}
              >
                <b>{pct}%</b>
              </div>
              <div>
                <p>Recebido</p>
                <strong>{money(received)}</strong>
                <p>Em aberto</p>
                <strong>{money(open)}</strong>
              </div>
            </div>
          </section>
        )}
        {role !== "Administrador" && (
          <section className="demo-card demo-stack">
            <h2>Próximos avisos</h2>
            {data.invoices
              .filter((i) => i.reminders.length)
              .sort((a, b) => a.due.localeCompare(b.due))
              .slice(0, 3)
              .map((i) => (
                <div key={i.id} className={ui.entry}>
                  <CalendarClock size={16} />
                  <strong>{company(data, i.contact)}</strong>
                  <span>{displayDate(i.due)}</span>
                </div>
              ))}
            {!totals(data.invoices).queued && (
              <p className="demo-empty">Nenhum aviso na fila.</p>
            )}
          </section>
        )}
      </div>
      {restricted && (
        <Modal title="Acesso restrito" onClose={() => show(false)}>
          <p>
            Somente os perfis Financeiro e Administrador podem alterar
            pagamentos.
          </p>
          <button
            className="demo-btn primary"
            onClick={() => setRole("Financeiro")}
          >
            Trocar para Financeiro
          </button>
        </Modal>
      )}
    </>
  );
}
