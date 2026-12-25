"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  Archive,
  ArrowLeftRight,
  BadgeDollarSign,
  Blocks,
  Bot,
  CalendarDays,
  ChartColumn,
  CircleCheck,
  ClipboardCheck,
  FileText,
  Headphones,
  History,
  LayoutDashboard,
  ListChecks,
  MessageSquare,
  Package,
  ShoppingBag,
  ShoppingCart,
  Store,
  Users,
  Wallet,
  Wrench,
  X,
} from "lucide-react";
import { session } from "./session";

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
export const money = (cents: number) => brl.format(cents / 100);

type DemoContextValue = {
  slug: string;
  testActive: boolean;
  role: string;
  guided: boolean;
  setRole: (role: string) => void;
  complete: () => void;
  toast: (message: string) => void;
  nav: HTMLElement | null;
  storageIssue: () => void;
};
export const DemoContext = createContext<DemoContextValue | null>(null);

export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error("Abra o módulo dentro de uma demonstração.");
  return value;
}

// Só montado após o login local. Um estado por sistema, inclusive ao trocar de perfil.
export function useDemoState<T>(initial: T | (() => T)) {
  const { slug, storageIssue } = useDemo();
  const [state, setState] = useState<T>(
    () =>
      session(slug).load<T>("state") ??
      (typeof initial === "function" ? (initial as () => T)() : initial),
  );
  useEffect(() => {
    if (!session(slug).save("state", state)) storageIssue();
  }, [slug, state, storageIssue]);
  return [state, setState] as const;
}

function menuIcon(item: string) {
  const choices: [RegExp, typeof Blocks][] = [
    [/início|painel|geral|dashboard/i, LayoutDashboard],
    [/funil|cliente|pessoa|fornecedor/i, Users],
    [/agenda|lembrete/i, CalendarDays],
    [/fatura|financeiro|conta|caixa/i, Wallet],
    [/convers|atend/i, MessageSquare],
    [/regra|bot/i, Bot],
    [/estoque/i, Package],
    [/compra|carrinho/i, ShoppingCart],
    [/pdv|venda/i, BadgeDollarSign],
    [/histórico/i, History],
    [/loja|vitrine|catálogo/i, Store],
    [/pedido/i, ShoppingBag],
    [/equipamento/i, Wrench],
    [/documento|certificado|laudo/i, FileText],
    [/ordem|ordens|OS\b/i, ClipboardCheck],
    [/relatório|indicador/i, ChartColumn],
    [/vistoria|check/i, ListChecks],
    [/cadastro/i, Archive],
    [/suporte/i, Headphones],
    [/fluxo/i, ArrowLeftRight],
  ];
  return choices.find(([pattern]) => pattern.test(item))?.[1] ?? Blocks;
}

type Navigation = {
  items: readonly string[];
  active: string;
  onChange: (tab: string) => void;
};
export function ModuleNav({ items, active, onChange }: Navigation) {
  const { nav } = useDemo();
  if (!nav) return null;
  return createPortal(
    <>
      <div className="demo-links">
        {items.map((item) => {
          const Icon = menuIcon(item);
          return (
            <button
              key={item}
              type="button"
              aria-current={active === item ? "page" : undefined}
              onClick={() => onChange(item)}
            >
              <Icon size={18} aria-hidden />
              {item}
            </button>
          );
        })}
      </div>
      <select
        className="demo-select-nav"
        value={active}
        aria-label="Módulo"
        onChange={(e) => onChange(e.target.value)}
      >
        {items.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
    </>,
    nav,
  );
}

type Metric = { label: string; value: ReactNode; hint?: string };
const icons = [ChartColumn, Wallet, CalendarDays, CircleCheck, Users];
export function Stats({ items }: { items: readonly Metric[] }) {
  return (
    <dl className="demo-stats">
      {items.map(({ label, value, hint }, index) => {
        const Icon = icons[index % icons.length];
        return (
          <div key={label} className="demo-card">
            <dt>
              <Icon aria-hidden size={17} />
              {label}
            </dt>
            <dd>{value}</dd>
            {hint && <dd className="demo-muted">{hint}</dd>}
          </div>
        );
      })}
    </dl>
  );
}

export function Bars({
  items,
}: {
  items: readonly { label: string; value: number }[];
}) {
  const max = Math.max(1, ...items.map((i) => Math.abs(i.value)));
  return (
    <dl className="demo-bars">
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value.toLocaleString("pt-BR")}</dd>
          <div aria-hidden>
            <span style={{ width: (Math.abs(value) / max) * 100 + "%" }} />
          </div>
        </div>
      ))}
    </dl>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const modal = ref.current!;
    const previous = document.activeElement;
    modal.showModal();
    return () => {
      modal.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      className="demo-modal"
      ref={ref}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="demo-row">
        <h2 id={id}>{title}</h2>
        <button
          type="button"
          aria-label="Fechar janela"
          onClick={onClose}
          className="demo-btn"
        >
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
