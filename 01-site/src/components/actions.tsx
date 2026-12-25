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
  MousePointerClick,
  ArrowLeft,
  LoaderCircle,
} from "lucide-react";
import { base, whatsapp, track } from "@/content/brand";
import { products } from "@/content/products";
import {
  sampleInvoice,
  registerPayment,
  undoPayment,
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
export function Sample() {
  const [invoice, setInvoice] = useState(sampleInvoice),
    paid = invoice.paid;
  return (
    <div className={"scene " + (paid ? "settled" : "")}>
      <div className="try">
        <MousePointerClick size={16} /> Demonstração interativa
      </div>
      <div className="receipt">
        <div className="rc-title">
          <span className="app-icon">
            <ReceiptText size={20} />
          </span>
          <strong>Contas a receber</strong>
          <span className="dots" aria-hidden="true">
            •••
          </span>
        </div>
        <div className="rc-main">
          <div className="rc-sub">
            Fatura #1048{" "}
            <span className="tag">{paid ? "Paga" : "Em aberto"}</span>
          </div>
          <div className="balance" aria-live="polite">
            {paid ? "R$ 0,00" : "R$ 480,00"}
          </div>
          <div className="rc-detail">
            {paid
              ? "Pagamento de R$ 480,00 registrado"
              : "Saldo em aberto · Vence hoje"}
          </div>
          <button
            className="btn blue"
            onClick={() => {
              if (!paid) track("tarefa", "inicio", "cobranca");
              setInvoice(paid ? undoPayment : registerPayment);
            }}
          >
            {paid ? <Undo2 size={17} /> : <Check size={19} />}{" "}
            {paid ? "Desfazer pagamento" : "Registrar pagamento"}
          </button>
        </div>
      </div>
      <div aria-hidden="true" className="bridge">
        <i />
      </div>
      <div className="alertbox" role="status">
        <span className="bell">
          {paid ? <BellOff size={23} /> : <BellRing size={23} />}
        </span>
        <div>
          <small>WhatsApp · Simulação</small>
          <strong>
            {paid ? "Lembrete cancelado" : "Lembrete agendado para as 15h"}
          </strong>
          <span>
            {paid
              ? "A fatura foi paga. Nada será enviado."
              : "O cliente será avisado se a conta ficar em aberto."}
          </span>
        </div>
      </div>
      <div className="tip">
        {paid ? (
          <Chat
            kind="effects"
            subject="Quero automatizar as cobranças da minha empresa."
          >
            Quero automatizar minhas cobranças <ArrowUpRight size={16} />
          </Chat>
        ) : (
          "Teste com dados fictícios. Nenhuma mensagem será enviada."
        )}
      </div>
    </div>
  );
}
type Result = { ok: boolean; mensagem: string };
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
      return { ok: r.ok && data.ok, mensagem: data.mensagem };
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
const suggestions: Record<string, [string, string][]> = {
  gestao: [
    ["Estoque", "Quero controlar as entradas e saídas do estoque."],
    ["Vendas", "Preciso registrar as vendas e emitir pedidos."],
    ["Financeiro", "Quero acompanhar as contas a pagar e a receber."],
  ],
  vistoria: [
    [
      "Checklist digital",
      "Quero preencher checklists de vistoria pelo celular.",
    ],
    [
      "Fotos e assinatura",
      "Preciso anexar fotos e coletar a assinatura do cliente.",
    ],
    ["Laudos em PDF", "Quero gerar laudos em PDF automaticamente."],
    ["Certificado com QR Code", "Preciso validar certificados por QR Code."],
  ],
  cobranca: [
    ["Lembretes", "Quero automatizar lembretes de vencimento pelo WhatsApp."],
    [
      "Baixa automática",
      "Preciso cancelar a cobrança assim que o cliente pagar.",
    ],
    [
      "Atendimento",
      "Quero organizar as conversas e o histórico de cada cliente.",
    ],
  ],
  campo: [
    ["Agenda", "Quero distribuir visitas entre os técnicos da equipe."],
    [
      "Ordem de serviço",
      "Preciso abrir e concluir ordens de serviço pelo celular.",
    ],
    ["Comprovante", "Quero enviar o comprovante da visita ao cliente."],
  ],
  loja: [
    ["Catálogo", "Quero mostrar meus produtos e receber pedidos online."],
    ["Pix", "Preciso confirmar pagamentos por Pix."],
    ["Entregas", "Quero acompanhar os pedidos até a entrega."],
  ],
  automacao: [
    ["WhatsApp", "Quero enviar confirmações e avisos pelo WhatsApp."],
    [
      "Planilhas",
      "Preciso atualizar as planilhas sem digitar os dados duas vezes.",
    ],
    ["Integração", "Quero conectar os sistemas que já utilizo."],
  ],
  ia: [
    ["Atendimento", "Quero responder dúvidas com base no meu catálogo."],
    ["Documentos", "Preciso extrair informações de documentos."],
    ["Triagem", "Quero classificar as solicitações da equipe."],
  ],
  app: [
    [
      "Área do cliente",
      "Quero que meus clientes acompanhem solicitações pelo aplicativo.",
    ],
    [
      "Uso interno",
      "Preciso de um aplicativo para minha equipe registrar tarefas.",
    ],
    [
      "Modo offline",
      "Quero trabalhar mesmo sem internet e sincronizar depois.",
    ],
  ],
  web: [
    ["Portal", "Quero criar um portal com login para meus clientes."],
    ["Painel", "Quero acompanhar os indicadores da empresa em tempo real."],
    ["Agendamento", "Preciso receber agendamentos online."],
  ],
  outro: [
    ["Organizar processos", "Preciso organizar as tarefas da minha equipe."],
    [
      "Substituir planilhas",
      "Quero substituir minhas planilhas por um sistema.",
    ],
    [
      "Avaliar uma ideia",
      "Quero conversar sobre a viabilidade de um novo projeto.",
    ],
  ],
};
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
        <Chat
          subject={
            test
              ? "Quero tirar uma dúvida sobre a demonstração."
              : "Pedi um orçamento pelo site sobre " +
                subject +
                ". Podemos conversar?"
          }
          origin={test ? "teste" : "orcamento"}
        >
          <ZapIcon /> Continuar no WhatsApp
        </Chat>
        {test ? (
          <p>
            Já é cliente?{" "}
            <a href="#avaliacoes">Avalie sua experiência no Google</a>.
          </p>
        ) : (
          <small>
            Use o botão se quiser acrescentar alguma informação ao pedido.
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
                : "Este número é meu. Autorizo a confirmação automática no WhatsApp e o contato da 4D Tech sobre este orçamento."}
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
