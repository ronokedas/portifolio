"use client";
import { useMemo, useState, type ReactNode } from "react";
import QRCode from "qrcode";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { base, url } from "@/content/brand";
import { moment } from "./time";
import type { Audit } from "./rules";
import ui from "./operations.module.css";

export function Scan({ path, label }: { path: string; label: string }) {
  const { size, d } = useMemo(() => {
    const matrix = QRCode.create(url + path, {
      errorCorrectionLevel: "M",
    }).modules;
    const modules = [];
    for (let y = 0; y < matrix.size; y++)
      for (let x = 0; x < matrix.size; x++)
        if (matrix.get(y, x))
          modules.push("M" + (x + 4) + " " + (y + 4) + "h1v1h-1z");
    return { size: matrix.size + 8, d: modules.join("") };
  }, [path]);
  return (
    <div className={ui.scan}>
      <svg
        role="img"
        aria-label={"QR para " + label}
        viewBox={"0 0 " + size + " " + size}
        width="196"
        height="196"
        shapeRendering="crispEdges"
      >
        <rect width={size} height={size} fill="white" />
        <path fill="#081927" d={d} />
      </svg>
      <a
        className="demo-btn"
        href={base + path}
        target="_blank"
        rel="noopener noreferrer"
      >
        {label} <ExternalLink size={16} aria-hidden />
      </a>
    </div>
  );
}

export function Timeline({ events }: { events: Audit[] }) {
  const [actor, setActor] = useState("");
  const actors = Array.from(new Set(events.map((e) => e.by)));
  const active = actors.includes(actor) ? actor : "";
  return (
    <section className="demo-card demo-stack">
      <div className="demo-row">
        <h3>Linha do tempo</h3>
        <select
          aria-label="Filtrar histórico por perfil"
          value={active}
          onChange={(e) => setActor(e.target.value)}
        >
          <option value="">Todos os perfis</option>
          {actors.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>
      <ol className={ui.timeline}>
        {events
          .filter((e) => !active || e.by === active)
          .map((e, i) => (
            <li key={i}>
              <strong>{e.text}</strong>
              <span>
                {e.by} · {moment(e.when)}
              </span>
            </li>
          ))}
      </ol>
    </section>
  );
}

type Item = { id: number; label: string; detail: string; stage: string };
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function Directory({
  name,
  rows,
  onPick,
  current,
  extra,
}: {
  name: string;
  rows: Item[];
  onPick: (id: number) => void;
  current?: number;
  extra?: ReactNode;
}) {
  const [text, search] = useState("");
  const [stage, filter] = useState("");
  const [order, sort] = useState("original");
  const [page, go] = useState(0);
  const shown = rows.filter(
    (r) =>
      (!stage || r.stage === stage) &&
      normalize([r.id, r.label, r.detail, r.stage].join(" ")).includes(
        normalize(text.trim()),
      ),
  );
  if (order === "name")
    shown.sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
  if (order === "new") shown.sort((a, b) => b.id - a.id);
  const pages = Math.max(1, Math.ceil(shown.length / 5)),
    active = Math.min(page, pages - 1);
  return (
    <section className="demo-card demo-stack">
      <div className="demo-row">
        <h2>{name === "OS" ? "Ordens de serviço" : "Vistorias"}</h2>
        {extra}
      </div>
      <input
        aria-label={"Buscar " + name}
        type="search"
        placeholder={"Buscar " + name + " ou cliente"}
        value={text}
        onChange={(e) => {
          search(e.target.value);
          go(0);
        }}
      />
      <div className={ui.split}>
        <select
          aria-label="Filtrar por situação"
          value={stage}
          onChange={(e) => {
            filter(e.target.value);
            go(0);
          }}
        >
          <option value="">Todas as situações</option>
          {Array.from(new Set([...rows.map((r) => r.stage), stage]))
            .filter(Boolean)
            .map((s) => (
              <option key={s}>{s}</option>
            ))}
        </select>
        <select
          aria-label="Ordenar"
          value={order}
          onChange={(e) => {
            sort(e.target.value);
            go(0);
          }}
        >
          <option value="original">Padrão</option>
          <option value="name">Cliente A–Z</option>
          <option value="new">Mais recentes</option>
        </select>
      </div>
      <div className={ui.list}>
        {shown.slice(active * 5, active * 5 + 5).map((row) => (
          <button
            type="button"
            className={ui.line}
            aria-current={current === row.id ? "true" : undefined}
            key={row.id}
            onClick={() => onPick(row.id)}
          >
            <span>
              <strong>{row.label}</strong>
              <small>{row.detail}</small>
            </span>
            <span className="demo-badge">{row.stage}</span>
          </button>
        ))}
      </div>
      {!shown.length && (
        <p className="demo-empty">Nenhum resultado. Revise os filtros.</p>
      )}
      <div className="demo-row">
        <span className="demo-muted" role="status">
          {shown.length} {shown.length === 1 ? "registro" : "registros"} ·{" "}
          {active + 1} de {pages}
        </span>
        <div className={ui.buttons}>
          <button
            className="demo-btn"
            aria-label="Página anterior"
            disabled={active === 0}
            onClick={() => go(active - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            className="demo-btn"
            aria-label="Próxima página"
            disabled={active >= pages - 1}
            onClick={() => go(active + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}

export function Evidence() {
  return (
    <figure className={ui.evidence}>
      <svg
        viewBox="0 0 240 128"
        width="160"
        height="86"
        role="img"
        aria-label="Ilustração de uma placa de identificação no equipamento"
      >
        <rect width="240" height="128" fill="#8aa2b4" />
        <path d="M0 0h240v20L0 56z" fill="#b4cfdf" />
        <g transform="translate(27 13) rotate(-3 94 48)">
          <rect x="3" y="4" width="188" height="99" rx="5" fill="#63798a" />
          <rect width="188" height="99" rx="5" fill="#f2f7fc" />
          <g fill="#667986">
            {[9, 179].map((x) => (
              <g key={x}>
                <circle cx={x} cy="9" r="3" />
                <circle cx={x} cy="90" r="3" />
              </g>
            ))}
          </g>
          <text x="20" y="26" fontSize="14" fontWeight="bold" fill="#153e58">
            EQ · SÉRIE DEMO
          </text>
          <path d="M21 40h144M21 50h92" stroke="#86a1b3" strokeWidth="4" />
          <path
            d="M21 73h145"
            stroke="#102f4c"
            strokeWidth="19"
            strokeDasharray="2 3 1 4 2 1 5 2"
          />
        </g>
      </svg>
      <figcaption>Foto de exemplo · ilustração da identificação</figcaption>
    </figure>
  );
}
