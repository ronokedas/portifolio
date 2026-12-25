import { ChevronLeft, ChevronRight, Search, TriangleAlert } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Modal } from "@/demos/shared";
import ui from "./painel.module.css";

export function Pager<T>({
  items,
  perPage = 6,
  children,
}: {
  items: T[];
  perPage?: number;
  children: (items: T[]) => ReactNode;
}) {
  const [page, setPage] = useState(1);
  const pages = Math.ceil(items.length / perPage);
  const current = Math.min(page, pages);
  if (!items.length)
    return (
      <p className="demo-empty">
        Nenhum resultado. Revise os filtros ou cadastre um item.
      </p>
    );
  return (
    <>
      {children(items.slice((current - 1) * perPage, current * perPage))}
      {pages > 1 && (
        <div className={ui.footer}>
          <span className="demo-muted" aria-live="polite">
            {items.length} resultados · Página {current} de {pages}
          </span>
          <div className="demo-row">
            <button
              className="demo-btn"
              aria-label="Página anterior"
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              className="demo-btn"
              aria-label="Próxima página"
              disabled={current === pages}
              onClick={() => setPage(current + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function SearchBox({
  query,
  onChange,
  placeholder,
}: {
  query: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className={ui.search}>
      <Search size={17} aria-hidden />
      <input
        type="search"
        aria-label="Buscar"
        placeholder={placeholder}
        value={query}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function Select({
  label,
  value,
  setValue,
  options,
  all,
}: {
  label: string;
  value: string;
  setValue: (value: string) => void;
  options: readonly string[];
  all?: string;
}) {
  return (
    <select
      value={value}
      aria-label={label}
      onChange={(e) => setValue(e.target.value)}
    >
      {all && <option value="">{all}</option>}
      {options.map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return message ? (
    <p role="alert" className={ui.error}>
      <TriangleAlert size={18} aria-hidden />
      {message}
    </p>
  ) : null;
}

export function Confirm({
  title,
  onClose,
  onConfirm,
  button,
  danger = true,
  message,
  children,
}: {
  title: string;
  onClose: () => void;
  onConfirm: () => void;
  button: string;
  danger?: boolean;
  message: string;
  children: ReactNode;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="demo-stack">
        {children}
        <ErrorBox message={message} />
        <div className="demo-row">
          <button
            className={"demo-btn " + (danger ? "danger" : "primary")}
            onClick={onConfirm}
          >
            {button}
          </button>
          <button className="demo-btn" onClick={onClose}>
            Voltar
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function StatusField({ active }: { active: boolean }) {
  return (
    <label>
      Situação
      <select name="active" defaultValue={active ? "1" : "0"}>
        <option value="1">Ativo</option>
        <option value="0">Inativo</option>
      </select>
    </label>
  );
}

export function PriceField({
  value,
  cost = false,
}: {
  value: number;
  cost?: boolean;
}) {
  return (
    <label>
      {cost ? "Custo" : "Preço"} (R$)
      <input
        name={cost ? "cost" : "price"}
        defaultValue={value ? (value / 100).toFixed(2).replace(".", ",") : ""}
        inputMode="decimal"
        maxLength={9}
        placeholder="0,00"
        required
      />
    </label>
  );
}

export function NameField({ name }: { name: string }) {
  return (
    <label>
      Nome
      <input
        name="name"
        defaultValue={name}
        autoComplete="off"
        required
        minLength={2}
        maxLength={50}
        placeholder="Use um nome fictício"
      />
    </label>
  );
}

export function download(content: string | Blob, name: string) {
  const blob =
    typeof content === "string"
      ? new Blob([content], { type: "text/csv;charset=utf-8" })
      : content;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
