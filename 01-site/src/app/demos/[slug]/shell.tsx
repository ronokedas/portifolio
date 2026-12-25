"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarCheck,
  Check,
  ChevronDown,
  CircleHelp,
  ClipboardCheck,
  FlaskConical,
  LayoutGrid,
  LogOut,
  MessageCircle,
  MessageSquareText,
  RotateCcw,
  Settings2,
  ShoppingBag,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { base, track, whatsapp } from "@/content/brand";
import { DemoContext, Modal } from "@/demos/shared";
import { catalog, type Slug } from "@/demos/shared/catalog";
import { idleState, session } from "@/demos/shared/session";

const loading = () => (
  <p className="demo-empty" role="status">
    Abrindo sistema…
  </p>
);
const systems = {
  gestao: dynamic(() => import("@/demos/gestao"), { loading }),
  loja: dynamic(() => import("@/demos/loja"), { loading }),
  campo: dynamic(() => import("@/demos/campo"), { loading }),
  vistoria: dynamic(() => import("@/demos/vistoria"), { loading }),
  cobranca: dynamic(() => import("@/demos/cobranca"), { loading }),
};
const icons = {
  gestao: LayoutGrid,
  loja: ShoppingBag,
  campo: CalendarCheck,
  vistoria: ClipboardCheck,
  cobranca: MessageSquareText,
};
type Access = {
  role: string;
  guided: boolean;
  last: number;
  complete: boolean;
};

export default function Shell({
  slug,
  testActive,
}: {
  slug: Slug;
  testActive: boolean;
}) {
  const { name, title, summary, task, effect, roles, subject } = catalog[slug];
  const Icon = icons[slug];
  const System = systems[slug];
  const [ready, setReady] = useState(false);
  const [role, changeRole] = useState("");
  const [nav, setNav] = useState<HTMLElement | null>(null);
  const [epoch, setEpoch] = useState(0);
  const [guided, setGuided] = useState(true);
  const [completed, setCompleted] = useState(false);
  const [warning, setWarning] = useState(false);
  const [memoryOnly, setMemoryOnly] = useState(false);
  const [message, setMessage] = useState("");
  const [dialog, setDialog] = useState<"options" | "reset" | "logout" | null>(
    null,
  );
  const last = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const toast = useCallback((message: string) => {
    window.clearTimeout(timer.current);
    setMessage(message);
    timer.current = window.setTimeout(() => setMessage(""), 4000);
  }, []);
  const storageIssue = useCallback(() => setMemoryOnly(true), []);
  const reset = useCallback(
    (stay: boolean, reason: string) => {
      session(slug).remove();
      setDialog(null);
      setWarning(false);
      setGuided(true);
      setCompleted(false);
      changeRole(stay ? roles[0] : "");
      last.current = Date.now();
      setEpoch((n) => n + 1);
      window.scrollTo(0, 0);
      toast(reason);
    },
    [roles, slug, toast],
  );

  useEffect(() => {
    const id = window.setTimeout(() => {
      const stored = session(slug);
      const access = stored.load<Access>("access");
      if (
        access &&
        roles.includes(access.role) &&
        idleState(access.last, Date.now()) !== "expired"
      ) {
        last.current = access.last;
        changeRole(access.role);
        setGuided(access.guided);
        setCompleted(access.complete);
        setWarning(idleState(last.current, Date.now()) === "warning");
      } else stored.remove();
      setReady(true);
    }, 0);
    return () => {
      window.clearTimeout(id);
      window.clearTimeout(timer.current);
    };
  }, [roles, slug]);

  useEffect(() => {
    if (!role) return;
    const save = () => {
      const data: Access = {
        role,
        guided,
        last: last.current,
        complete: completed,
      };
      if (!session(slug).save("access", data)) storageIssue();
    };
    const check = () => {
      const status = idleState(last.current, Date.now());
      if (status === "expired")
        reset(
          false,
          "Sessão encerrada por inatividade. Os exemplos foram restaurados.",
        );
      else if (status === "warning") setWarning(true);
      return status;
    };
    const touch = (event: Event) => {
      if (check() === "expired") {
        event.preventDefault();
        event.stopPropagation();
      } else if (!warning) {
        last.current = Date.now();
        save();
      }
    };
    save();
    const id = window.setInterval(check, 1000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    window.addEventListener("pointerdown", touch, true);
    window.addEventListener("keydown", touch, true);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
      window.removeEventListener("pointerdown", touch, true);
      window.removeEventListener("keydown", touch, true);
    };
  }, [role, slug, guided, completed, warning, epoch, reset, storageIssue]);

  function setRole(next: string) {
    if (!roles.includes(next)) return;
    changeRole(next);
    setDialog(null);
    setMessage("");
  }
  function complete() {
    if (!completed) track("tarefa", "demo", slug);
    setCompleted(true);
  }
  function resume() {
    if (idleState(last.current, Date.now()) === "expired")
      reset(false, "Sessão encerrada por inatividade.");
    else {
      last.current = Date.now();
      setWarning(false);
    }
  }
  const logo = (
    <img
      src={base + "/marca.svg"}
      alt="4D Tech - Sistemas"
      width="145"
      height="48"
    />
  );
  const options = (
    <>
      <button
        type="button"
        onClick={() => {
          setGuided(!guided);
          setDialog(null);
        }}
      >
        <CircleHelp size={17} />
        {guided ? "Ocultar" : "Mostrar"} roteiro
      </button>
      <button
        type="button"
        aria-label="Restaurar dados da demonstração"
        onClick={() => setDialog("reset")}
      >
        <RotateCcw size={17} />
        Restaurar dados
      </button>
      <button type="button" onClick={() => setDialog("logout")}>
        <LogOut size={17} />
        Sair
      </button>
    </>
  );
  const contact = (
    <a
      className="demo-conversation"
      href={whatsapp(subject)}
      onClick={() => track("conversa", "demo", slug)}
      rel="noopener noreferrer"
      target="_blank"
    >
      <MessageCircle size={18} />
      Falar com Rosano
      <ArrowUpRight size={14} />
    </a>
  );

  return (
    <div className={"demo-root " + (role ? "demo-open" : "demo-guest")}>
      <div className="demo-banner">
        <a href={base}>
          <ArrowLeft size={16} />
          Voltar ao portfólio
        </a>
        <span>
          <FlaskConical size={15} />
          <span>Demonstração · </span>Dados fictícios
        </span>
        <a href={base + "?demo=" + slug + "#orcamento"}>
          Quero um sistema assim
          <ArrowUpRight size={16} />
        </a>
      </div>
      {!role ? (
        <main className="demo-login" id="conteudo">
          <section>
            {logo}
            <div>
              <div className="demo-system-icon">
                <Icon size={29} />
              </div>
              <h1>{title}</h1>
              <p>{summary}</p>
            </div>
            <div className="demo-preview">
              <span>
                <Sparkles size={16} />
                Para experimentar
              </span>
              <strong>{task}</strong>
              <p>{effect}</p>
            </div>
          </section>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!ready) return;
              last.current = Date.now();
              changeRole(roles[0]);
              track("demo", "demo", slug);
              window.scrollTo(0, 0);
            }}
          >
            <div>
              <h2>Acesso de demonstração</h2>
              <p className="demo-muted">Tudo preenchido para você explorar.</p>
            </div>
            <label>
              Usuário
              <input
                readOnly
                value={slug + "@exemplo.invalid"}
                autoComplete="off"
              />
            </label>
            <label>
              Senha
              <input
                readOnly
                value="treino-4d"
                type="password"
                autoComplete="off"
              />
            </label>
            <label className="demo-row">
              <input
                checked={guided}
                onChange={(e) => setGuided(e.target.checked)}
                type="checkbox"
              />
              Mostrar roteiro ao entrar
            </label>
            <button className="demo-btn primary" disabled={!ready}>
              Entrar
              <ArrowRight size={18} />
            </button>
            <p className="demo-muted">
              Comece como {roles[0]}. Troque de perfil dentro do sistema.
            </p>
            {contact}
          </form>
        </main>
      ) : (
        <DemoContext.Provider
          value={{
            slug,
            role,
            setRole,
            toast,
            complete,
            guided,
            nav,
            storageIssue,
            testActive,
          }}
        >
          <div className="demo-work">
            <aside className="demo-side">
              {logo}
              <span className="demo-section-label">Módulos</span>
              <nav aria-label="Navegação do sistema" ref={setNav} />
              <button
                type="button"
                className="demo-btn demo-settings"
                aria-label="Opções da demonstração"
                onClick={() => setDialog("options")}
              >
                <Settings2 size={19} />
              </button>
              <div className="demo-options">
                {options}
                {contact}
              </div>
            </aside>
            <main id="conteudo" className="demo-main">
              <header>
                <h1>
                  <span>
                    <Icon size={22} />
                  </span>
                  {name}
                </h1>
                <label className="demo-profile">
                  <UserRound size={18} />
                  <select
                    aria-label="Perfil"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    {roles.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} />
                </label>
              </header>
              {memoryOnly && (
                <p role="alert">
                  O navegador bloqueou o armazenamento. Recarregar a página
                  apagará suas alterações.
                </p>
              )}
              {guided && (
                <div className="demo-guide">
                  {completed ? (
                    <BadgeCheck size={22} />
                  ) : (
                    <Sparkles size={20} />
                  )}
                  <p>
                    <strong>{completed ? "Tarefa concluída." : task}</strong>{" "}
                    {effect}
                  </p>
                  <button
                    aria-label="Ocultar roteiro"
                    type="button"
                    onClick={() => setGuided(false)}
                  >
                    <X size={17} />
                  </button>
                </div>
              )}
              <System key={epoch} role={role} />
              <footer>
                Simulação local · Use somente dados fictícios. A sessão expira
                após 60 minutos de inatividade.
              </footer>
            </main>
          </div>
          {dialog === "options" && (
            <Modal
              title="Opções da demonstração"
              onClose={() => setDialog(null)}
            >
              <div className="demo-options">
                {options}
                {contact}
              </div>
            </Modal>
          )}
          {dialog && dialog !== "options" && (
            <Modal
              title={
                dialog === "reset"
                  ? "Restaurar dados da demonstração?"
                  : "Sair da demonstração?"
              }
              onClose={() => setDialog(null)}
            >
              <p>
                As alterações feitas em {name} serão apagadas. Os outros
                sistemas ficarão como estão.
              </p>
              <div className="demo-row">
                <button className="demo-btn" onClick={() => setDialog(null)}>
                  Cancelar
                </button>
                <button
                  className="demo-btn danger"
                  onClick={() =>
                    reset(dialog === "reset", "Dados de exemplo restaurados.")
                  }
                >
                  {dialog === "reset" ? "Restaurar dados" : "Sair e limpar"}
                </button>
              </div>
            </Modal>
          )}
          {warning && (
            <Modal title="Sua sessão vai expirar" onClose={resume}>
              <p>
                Faltam até cinco minutos para a limpeza automática dos dados
                desta demonstração.
              </p>
              <button className="demo-btn primary" onClick={resume}>
                Continuar sessão
              </button>
            </Modal>
          )}
        </DemoContext.Provider>
      )}
      <div role="status" aria-live="polite">
        {message && (
          <div className="demo-toast">
            <Check size={17} />
            {message}
            <button aria-label="Fechar aviso" onClick={() => setMessage("")}>
              <X size={17} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
