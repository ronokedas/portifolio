"use client";
import {
  useEffect,
  useState,
  useRef,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Menu,
  X,
  Undo2,
  BellRing,
  BellOff,
  ReceiptText,
  ArrowLeft,
  LoaderCircle,
} from "lucide-react";
import { base, whatsapp, track } from "@/content/brand";
import { suggestions, replyDraft, projectQuestion } from "@/content/brief";
import { products } from "@/content/products";
import {
  sampleInvoice,
  registerPayment,
  openPayment,
} from "@/demos/cobranca/payment";

export function ZapIcon() {
  return (
    <svg
      width="22"
      height="22"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d="M4.15 17.22A9.45 9.45 0 1 1 7.6 20.6L2.36 22l1.79-4.78Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        fill="currentColor"
        d="M8.15 6.82q.7-.45 1.25.05l1.23 2.76c.2.53-.3.96-.99 1.77.9 1.65 2.1 2.61 3.7 3.29l1.31-1.49q.3-.28.67-.09l2.45 1.2c.49.24.08 1.79-.34 2.22-2.96 3.06-10.9-3.01-10.58-7.12q.07-1.56 1.3-2.59"
      />
    </svg>
  );
}
export function Chat({
  children = "Falar no WhatsApp",
  subject,
  kind = "btn green",
  origin = "inicio",
}: {
  children?: ReactNode;
  subject?: string;
  kind?: string;
  origin?: string;
}) {
  return (
    <a
      className={kind}
      aria-label={kind.startsWith("float") ? "Falar no WhatsApp" : undefined}
      href={whatsapp(subject)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track("conversa", origin)}
    >
      {children}
    </a>
  );
}
export function Nav() {
  const [show, set] = useState(false);
  useEffect(() => {
    track("visita", "inicio");
  }, []);
  useEffect(() => {
    if (!show) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        set(false);
        document.querySelector<HTMLButtonElement>(".burger")?.focus();
      }
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [show]);
  return (
    <header className="nav">
      <div className="wrap">
        <a href="#inicio" onClick={() => set(false)}>
          <img
            className="mark"
            src={base + "/marca.svg"}
            alt="4D Tech - Sistemas"
            width="166"
            height="38"
          />
        </a>
        <nav
          aria-label="Principal"
          id="navlinks"
          className={show ? "reveal" : ""}
          onClick={() => set(false)}
        >
          {[
            "Demonstrações",
            "Serviços",
            "Como trabalhamos",
            "Sobre",
            "Dúvidas",
          ].map((v, i) => (
            <a
              href={
                "#" + ["demos", "servicos", "processo", "sobre", "duvidas"][i]
              }
              key={v}
            >
              {v}
            </a>
          ))}
        </nav>
        <Chat kind="navchat">
          <ZapIcon /> <span>WhatsApp</span>
          <ArrowUpRight size={15} />
        </Chat>
        <button
          aria-controls="navlinks"
          aria-label={show ? "Fechar menu" : "Abrir menu"}
          aria-expanded={show}
          onClick={() => set(!show)}
          className="burger"
        >
          {show ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
const examples = [
  {
    id: 1048,
    tab: "Vence hoje",
    name: "Ana",
    item: "Mensalidade",
    due: "vence hoje",
    amount: sampleInvoice.amount,
  },
  {
    id: 1049,
    tab: "Em atraso",
    name: "Lucas",
    item: "Manutenção",
    due: "venceu há 3 dias",
    amount: 125000,
  },
  {
    id: 1050,
    tab: "Parcelada",
    name: "Lívia",
    item: "Parcela 2 de 4",
    due: "vence amanhã",
    amount: 32000,
  },
];
const brl = (cents: number) =>
  "R$ " +
  (cents / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export function Sample() {
  const [index, pick] = useState(0);
  return <BillingExample key={index} index={index} pick={pick} />;
}

function BillingExample({
  index,
  pick,
}: {
  index: number;
  pick: (i: number) => void;
}) {
  const example = examples[index];
  const [history, save] = useState(() => [openPayment(example.amount)]);
  const invoice = history[history.length - 1];
  const { amount, balance, paid, sent } = invoice;
  const received = amount - balance;
  const partial = received > 0 && !paid;
  const sentAt = history.find((row) => row.sent);
  const wasPartial = history.at(-2)?.balance === amount / 2;
  const lastAmount = history.at(-2)?.balance ?? amount;
  function change(next: typeof invoice) {
    save([...history, next]);
    track("tarefa", "inicio", "cobranca");
  }
  function undo() {
    save(history.slice(0, -1));
  }
  const shownBalance = sentAt?.balance ?? balance;
  const preview = paid
    ? "Pagamento confirmado, " +
      example.name +
      "! Recebemos " +
      brl(lastAmount) +
      ". A fatura #" +
      example.id +
      " está quitada."
    : "Olá, " +
      example.name +
      "! " +
      (shownBalance < amount
        ? "Recebemos " + brl(amount - shownBalance) + ". O saldo de "
        : "Sua fatura de ") +
      brl(shownBalance) +
      " " +
      example.due +
      ". Posso ajudar com o pagamento?";
  return (
    <div className={"scene " + (paid ? "settled" : "")}>
      <div className="receipt">
        <div className="rc-title">
          <span className="app-icon">
            <ReceiptText size={19} />
          </span>
          <strong>Contas a receber</strong>
          <button
            className="reset-bill"
            onClick={() => save([openPayment(amount)])}
          >
            <Undo2 size={14} /> Reiniciar
          </button>
        </div>
        <div className="rc-main">
          <div
            className="bill-pick"
            role="group"
            aria-label="Escolha a fatura para simular"
          >
            {examples.map((entry, i) => (
              <button
                key={entry.id}
                aria-pressed={i === index}
                onClick={() => pick(i)}
              >
                {entry.tab}
              </button>
            ))}
          </div>
          <div className="rc-sub">
            <span>
              {example.name} · {example.item}
            </span>
            <span className="tag">
              {paid
                ? "Paga"
                : partial
                  ? "Parcial"
                  : index === 1
                    ? "Vencida"
                    : "Em aberto"}
            </span>
          </div>
          <div className="balance" aria-live="polite">
            {brl(balance)}
          </div>
          <div className="rc-detail">
            Saldo da fatura #{example.id} · {brl(received)} recebidos
          </div>
          <progress
            max={amount}
            value={received}
            aria-label="Valor recebido"
            aria-valuetext={brl(received) + " de " + brl(amount)}
          />
          <div className="bill-actions">
            <button
              className="btn blue"
              onClick={() => (paid ? undo() : change(registerPayment(invoice)))}
            >
              {paid ? <Undo2 size={16} /> : <Check size={17} />}
              {paid
                ? "Desfazer pagamento"
                : partial
                  ? "Quitar saldo"
                  : "Registrar pagamento"}
            </button>
            {!paid && (
              <button
                className="part-pay"
                onClick={() =>
                  partial ? undo() : change({ ...invoice, balance: amount / 2 })
                }
              >
                {partial
                  ? sent && !history.at(-2)?.sent
                    ? "Voltar às 14h"
                    : "Desfazer parcial"
                  : "Receber 50%"}
              </button>
            )}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="bridge">
        <i />
      </div>
      <div className="alertbox" role="status">
        <div className="bill-feed">
          <div className="bill-status">
            {paid ? <BellOff size={17} /> : <BellRing size={17} />}
            <strong>
              {paid
                ? sent
                  ? "Cobrança encerrada"
                  : "Lembrete cancelado"
                : sent
                  ? "Lembrete simulado às 15h"
                  : partial
                    ? "Lembrete atualizado"
                    : "Lembrete agendado para as 15h"}
            </strong>
          </div>
          <div className="bubble">
            <small>
              <ZapIcon /> {paid ? "Recibo" : "WhatsApp"} · Simulação
            </small>
            {preview}
          </div>
          {!paid && !sent && (
            <button
              className="advance"
              onClick={() => change({ ...invoice, sent: true, reminders: [] })}
            >
              <ArrowRight size={16} /> Avançar para as 15h
            </button>
          )}
          {!paid && sent && (
            <span className="receipt-note">
              {partial && shownBalance !== balance
                ? "A baixa parcial foi registrada depois do lembrete."
                : "O cliente recebeu o aviso simulado. Registre o pagamento."}
            </span>
          )}
          {paid && (
            <span className="receipt-note">
              {wasPartial
                ? "As duas baixas completaram o valor da fatura. "
                : ""}
              Nenhuma cobrança pendente.
            </span>
          )}
        </div>
      </div>
      <div className="tip">
        Dados fictícios. Nenhuma mensagem real será enviada.
        <a href={base + "/demos/cobranca"} className="effects">
          Abrir o sistema completo <ArrowUpRight size={16} />
        </a>
      </div>
    </div>
  );
}
type Result = { ok: boolean; mensagem: string; pedido?: number };
async function send(
  route: string,
  body: Record<string, unknown>,
): Promise<Result> {
  try {
    const r = await fetch(base + "/api/" + route, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(38000),
    });
    const data = await r.json();
    if (typeof data.mensagem === "string")
      return {
        ok: r.ok && data.ok,
        mensagem: data.mensagem,
        pedido: data.pedido,
      };
  } catch {}
  return {
    ok: false,
    mensagem:
      "Não foi possível confirmar o pedido. Fale conosco pelo WhatsApp para verificar.",
  };
}
function tel(raw: string) {
  let n = raw.replace(/\D/g, "");
  if (n.length > 11 && n.startsWith("55")) n = n.slice(2);
  n = n.slice(0, 11);
  if (n.length > 7)
    return "(" + n.slice(0, 2) + ") " + n.slice(2, 7) + "-" + n.slice(7);
  if (n.length > 2) return "(" + n.slice(0, 2) + ") " + n.slice(2);
  return n;
}
function Honey() {
  return (
    <label className="trap" aria-hidden="true">
      Site
      <input name="site" autoComplete="off" tabIndex={-1} />
    </label>
  );
}
const options = [
  ...products,
  { slug: "automacao", name: "Automação e integrações" },
  { slug: "ia", name: "Inteligência artificial" },
  { slug: "app", name: "Aplicativo" },
  { slug: "web", name: "Sistema web" },
  { slug: "outro", name: "Outro projeto" },
];
function listenSelection(update: () => void) {
  window.addEventListener("popstate", update);
  return () => window.removeEventListener("popstate", update);
}
function useChosen() {
  const query = useSyncExternalStore(
    listenSelection,
    () => location.search,
    () => "",
  );
  const slug = new URLSearchParams(query).get("demo");
  return products.find((p) => p.slug === slug)?.slug || "";
}
export function HeroDemo() {
  const [active, enable] = useState<boolean | null>(null);
  const [billing, showBilling] = useState(false);
  useEffect(() => {
    fetch(base + "/api/teste-whatsapp", {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    })
      .then((r) => r.json())
      .then((data) => enable(data.ativo === true))
      .catch(() => enable(false));
  }, []);
  if (active === null)
    return (
      <div className="hero-demo demo-loading" role="status">
        Preparando demonstração…
      </div>
    );
  if (!active) return <Sample />;
  return (
    <div className="hero-demo">
      <div
        className="demo-switch"
        role="group"
        aria-label="Escolha como experimentar"
      >
        <button
          type="button"
          aria-pressed={!billing}
          onClick={() => showBilling(false)}
        >
          <ZapIcon /> Teste real
        </button>
        <button
          type="button"
          aria-pressed={billing}
          onClick={() => showBilling(true)}
        >
          <ReceiptText size={18} /> Simular cobrança
        </button>
      </div>
      <div hidden={billing}>
        <ContactForm test />
      </div>
      <div hidden={!billing}>
        <Sample />
      </div>
    </div>
  );
}
export function FloatingContact() {
  const [overlap, hide] = useState(false);
  useEffect(() => {
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      hide(visible.size > 0);
    });
    document
      .querySelectorAll(".intro, #orcamento")
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return (
    <Chat kind={overlap ? "float clear-form" : "float"}>
      <ZapIcon />
    </Chat>
  );
}
export function ContactForm({ test = false }: { test?: boolean }) {
  const [step, move] = useState(test ? 3 : 1),
    [category, choose] = useState(""),
    [need, describe] = useState(""),
    [name, setName] = useState(""),
    [number, phone] = useState(""),
    [pending, wait] = useState(false),
    [response, set] = useState<Result>();
  const requestId = useRef(""),
    demo = useChosen(),
    subject = options.find((p) => p.slug === (category || demo))?.name;
  const current = category || demo;
  const choices = suggestions[current] || suggestions.outro;
  function editSuggestion(sentence: string) {
    const next = need.includes(sentence)
      ? need.replace(sentence, "").replace(/ {2,}/g, " ").trim()
      : [need.trim(), sentence].filter(Boolean).join(" ");
    if (next.length <= 600) describe(next);
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    if (step < 3) {
      move(step + 1);
      return;
    }
    const data = new FormData(e.currentTarget);
    requestId.current ||= crypto.randomUUID();
    wait(true);
    set(undefined);
    const r = await send(test ? "teste-whatsapp" : "orcamento", {
      nome: data.get("nome"),
      telefone: number,
      consentimento: data.has("ok"),
      site: data.get("site"),
      origem: demo ? "demo" : test ? "inicio" : "orcamento",
      versao: test ? "1" : "2",
      demo: demo || undefined,
      id: requestId.current,
      ...(test ? {} : { categoria: current, necessidade: need }),
    });
    set(r);
    wait(false);
  }
  if (response?.ok)
    return (
      <div className="form thanks" role="status">
        <Check size={28} />
        <h3>{test ? "Teste solicitado" : "Pedido registrado"}</h3>
        <p>{response.mensagem}</p>
        {!test && (
          <div className="next-step">
            <strong>Quer adiantar a conversa com Rosano?</strong>
            <p>
              Conte o ramo da sua empresa e como sua equipe trabalha hoje.{" "}
              {projectQuestion(current)}
            </p>
          </div>
        )}
        <Chat
          subject={
            test
              ? "Quero tirar uma dúvida sobre a demonstração."
              : replyDraft(current, response.pedido)
          }
          origin={test ? "teste" : "orcamento"}
        >
          <ZapIcon /> {test ? "Continuar no WhatsApp" : "Responder ao Rosano"}
        </Chat>
        {test ? (
          <p>
            Já é cliente?{" "}
            <a href="#avaliacoes">Avalie sua experiência no Google</a>.
          </p>
        ) : (
          <small>
            Revise o texto antes de enviar. Não inclua senhas ou dados de
            clientes.
          </small>
        )}
      </div>
    );
  return (
    <form
      className={"form " + (test ? "instant" : "")}
      onSubmit={submit}
      onChange={() => {
        if (!pending) {
          set(undefined);
          requestId.current = "";
        }
      }}
    >
      {test ? (
        <h3>Receba um teste no seu WhatsApp</h3>
      ) : (
        <div className="progress">
          <strong>Seu projeto</strong> Etapa {step} de 3
        </div>
      )}
      {step === 1 && (
        <fieldset className="pick">
          <legend>Que tipo de sistema você procura?</legend>
          <div className="project-options">
            {options.map((o) => (
              <label key={o.slug}>
                <input
                  type="radio"
                  name="category"
                  required
                  checked={current === o.slug}
                  value={o.slug}
                  onChange={() => choose(o.slug)}
                />
                <span>{o.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {step === 2 && (
        <>
          <fieldset className="pick">
            <legend>{subject}</legend>
            <small>
              Escolha uma ou mais opções para preencher o texto. Você pode
              editar tudo depois.
            </small>
            <div className="suggestions">
              {choices.map(([title, sentence]) => (
                <button
                  key={title}
                  type="button"
                  aria-pressed={need.includes(sentence)}
                  disabled={
                    !need.includes(sentence) &&
                    (need.trim() + " " + sentence).length > 600
                  }
                  onClick={() => editSuggestion(sentence)}
                >
                  {need.includes(sentence) ? (
                    <Check size={15} />
                  ) : (
                    <span aria-hidden="true">+</span>
                  )}{" "}
                  {title}
                </button>
              ))}
            </div>
          </fieldset>
          <label>
            O que você quer resolver?
            <textarea
              rows={4}
              minLength={5}
              maxLength={600}
              value={need}
              onChange={(e) => describe(e.target.value)}
              required
              placeholder="Ex. Quero organizar os pedidos que chegam pelo WhatsApp e atualizar o estoque automaticamente."
            />
            <small>
              Não inclua dados de clientes ou informações sigilosas.
            </small>
          </label>
        </>
      )}
      {step === 3 && (
        <>
          {!test && (
            <p className="summary">
              <strong>{subject}</strong>
              <br />
              {need}
            </p>
          )}
          <label>
            Nome {test ? "(opcional)" : ""}
            <input
              autoComplete="given-name"
              name="nome"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={pending}
              required={!test}
              minLength={test ? 1 : 2}
              maxLength={80}
            />
          </label>
          <label>
            Seu WhatsApp com DDD
            <input
              autoComplete="tel"
              name="telefone"
              type="tel"
              disabled={pending}
              value={number}
              placeholder="(91) 90000-0000"
              required
              minLength={15}
              onChange={(e) => phone(tel(e.target.value))}
            />
          </label>
          <Honey />
          <label className="agree">
            <input type="checkbox" name="ok" disabled={pending} required />
            <span>
              {test
                ? "Autorizo a 4D Tech a enviar uma única mensagem de teste para este número, que é meu."
                : "Este número é meu. Autorizo a 4D Tech a enviar uma confirmação com perguntas pelo WhatsApp e a falar comigo sobre este orçamento."}
            </span>
          </label>
          <small>
            {test
              ? "Uma mensagem automática, sem publicidade."
              : "Os dados ficam com a equipe da 4D Tech. Sem publicidade."}{" "}
            <a href={base + "/privacidade"} target="_blank" rel="noopener">
              Privacidade e cancelamento
            </a>
          </small>
        </>
      )}
      {response && !response.ok && <p role="alert">{response.mensagem}</p>}
      <div className="formbar">
        {step > 1 && !test && (
          <button
            type="button"
            disabled={pending}
            onClick={() => move(step - 1)}
          >
            <ArrowLeft size={16} /> Voltar
          </button>
        )}
        <button className="btn blue" key={step} disabled={pending}>
          {pending ? (
            <>
              <LoaderCircle size={18} /> Enviando…
            </>
          ) : (
            <>
              {step < 3
                ? "Continuar"
                : test
                  ? "Receber teste no WhatsApp"
                  : "Pedir orçamento"}
              <ArrowRight size={18} />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
export function Stop() {
  const [number, phone] = useState(""),
    [result, set] = useState(""),
    [pending, wait] = useState(false);
  return (
    <form
      className="form"
      onSubmit={async (e) => {
        e.preventDefault();
        wait(true);
        set(
          (
            await send("preferencias", {
              telefone: number,
              bloquear: true,
              site: new FormData(e.currentTarget).get("site"),
            })
          ).mensagem,
        );
        wait(false);
      }}
    >
      <h2>Bloquear testes e retornos</h2>
      <Honey />
      <label>
        Meu WhatsApp com DDD
        <input
          type="tel"
          required
          minLength={15}
          value={number}
          placeholder="(91) 90000-0000"
          onChange={(e) => phone(tel(e.target.value))}
        />
      </label>
      <button className="btn blue" disabled={pending}>
        {pending ? "Aguarde…" : "Não receber testes ou retornos"}
      </button>
      <p role="status">{result}</p>
    </form>
  );
}
