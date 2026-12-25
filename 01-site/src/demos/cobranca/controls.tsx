import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Modal } from "@/demos/shared";
import type { Crm, Action } from "./rules";
import ui from "./crm.module.css";

export type Screen = {
  data: Crm;
  role: string;
  run: (action: Action) => string;
  go: (module: string) => void;
};
export function Pager<T>({
  items,
  children,
}: {
  items: T[];
  children: (item: T, index: number) => ReactNode;
}) {
  const size = 5;
  const [offset, move] = useState(0);
  const pages = Math.ceil(items.length / size);
  if (!pages)
    return (
      <p className="demo-empty">Nenhum resultado. Experimente outro filtro.</p>
    );
  const page = Math.min(offset, pages - 1);
  return (
    <>
      {items.slice(page * size, (page + 1) * size).map(children)}
      {pages > 1 && (
        <div className={"demo-row " + ui.pager}>
          <button
            className="demo-btn"
            aria-label="Página anterior"
            disabled={page === 0}
            onClick={() => move(page - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <span className="demo-muted">
            {page + 1} de {pages}
          </span>
          <button
            className="demo-btn"
            aria-label="Próxima página"
            disabled={page + 1 === pages}
            onClick={() => move(page + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </>
  );
}
export function useFilter() {
  const [search, find] = useState("");
  const [filter, select] = useState("");
  const [sort, order] = useState("recent");
  function normalize(str: string) {
    return str
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }
  function matches(text: string, value: string) {
    return (
      normalize(text).includes(normalize(search.trim())) &&
      (!filter || filter === value)
    );
  }
  function controls(filters: string[], invoices = false) {
    return (
      <div className={"demo-row " + ui.filters}>
        <label>
          <Search size={16} aria-hidden />
          <input
            aria-label="Buscar"
            type="search"
            placeholder={invoices ? "Empresa ou fatura" : "Buscar empresa"}
            value={search}
            onChange={(event) => find(event.target.value)}
          />
        </label>
        <select
          aria-label="Filtrar"
          value={filter}
          onChange={(e) => select(e.target.value)}
        >
          <option value="">
            {invoices ? "Todos os estados" : "Todas as etapas"}
          </option>
          {filters.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <select
          aria-label="Ordenar"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          <option value="recent">Ordem de cadastro</option>
          <option value="alpha">Empresa A–Z</option>
          {invoices && <option value="due">Vencimento</option>}
          {invoices && <option value="amount">Maior valor</option>}
        </select>
      </div>
    );
  }
  return {
    controls,
    matches,
    sort,
    key: JSON.stringify([search, filter, sort]),
  };
}
export function Confirm({
  title,
  description,
  button,
  onClose,
  confirm,
}: {
  title: string;
  description: string;
  button: string;
  onClose: () => void;
  confirm: () => string;
}) {
  const [error, fail] = useState("");
  return (
    <Modal title={title} onClose={onClose}>
      <p>{description}</p>
      {error && (
        <p role="alert" className={ui.error}>
          {error}
        </p>
      )}
      <div className="demo-row">
        <button className="demo-btn" onClick={onClose}>
          Voltar
        </button>
        <button
          className="demo-btn danger"
          onClick={() => {
            const result = confirm();
            if (result) fail(result);
            else onClose();
          }}
        >
          {button}
        </button>
      </div>
    </Modal>
  );
}
