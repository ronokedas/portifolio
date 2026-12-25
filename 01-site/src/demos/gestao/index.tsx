"use client";

import { useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CircleCheck,
  Clock3,
  Package,
  ShoppingCart,
  TriangleAlert,
} from "lucide-react";
import { ModuleNav, Stats, money, useDemo, useDemoState } from "@/demos/shared";
import { dateBR, dayKey, stamp } from "./comercio";
import {
  type Action,
  type ERP,
  type Entry,
  initialERP,
  totals,
  transact,
} from "./regras";
import { ErrorBox, Pager } from "./controles";
import { Directory } from "./cadastros";
import { Accounts } from "./financeiro";
import ui from "./painel.module.css";

export type Screen = {
  data: ERP;
  role: string;
  run: (action: Action) => ERP;
  go: (tab: string) => void;
};

const modules: Record<string, string[]> = {
  Administrador: [
    "PDV",
    "Visão geral",
    "Estoque",
    "Compras",
    "Clientes",
    "Fornecedores",
    "Financeiro",
    "Relatórios",
    "Histórico",
  ],
  Vendedor: ["PDV", "Clientes", "Minhas vendas"],
  Estoque: ["Estoque", "Compras", "Fornecedores"],
  Financeiro: ["Financeiro", "Visão geral", "Relatórios"],
};

export default function Management({ role }: { role: string }) {
  const [data, save] = useDemoState<ERP>(() => initialERP());
  const { complete } = useDemo();
  function run(action: Action) {
    const result = transact(data, role, action);
    save(result);
    if (
      action.kind === "Venda" &&
      result.ledger[0].total === 10000 &&
      action.product === 1 &&
      action.units === 2
    )
      complete();
    return result;
  }
  return <Workspace key={role} data={data} run={run} role={role} />;
}

function Workspace(props: Omit<Screen, "go">) {
  const { role, data } = props;
  const items = modules[role] || [];
  const [tab, go] = useState(items[0]);
  const { setRole } = useDemo();
  const screen = { ...props, go };
  return (
    <>
      <ModuleNav items={items} active={tab} onChange={go} />
      <div className={"demo-stack " + ui.workspace} key={tab}>
        {!items.includes(tab) ? (
          <section className="demo-card demo-stack" role="alert">
            <h2>Acesso restrito</h2>
            <p>
              Somente os perfis Financeiro e Administrador podem consultar as
              contas e registrar baixas.
            </p>
            <div className="demo-row">
              <button
                className="demo-btn primary"
                onClick={() => setRole("Financeiro")}
              >
                Trocar para Financeiro
              </button>
              <button className="demo-btn" onClick={() => go(items[0])}>
                Voltar
              </button>
            </div>
          </section>
        ) : tab === "PDV" || tab === "Compras" ? (
          <Counter {...screen} sale={tab === "PDV"} />
        ) : tab === "Visão geral" ? (
          <Dashboard {...screen} />
        ) : ["Clientes", "Fornecedores", "Estoque"].includes(tab) ? (
          <Directory {...screen} tab={tab} />
        ) : tab === "Histórico" ? (
          <section className="demo-card demo-stack">
            <h2>Histórico da sessão</h2>
            {!data.history.length ? (
              <p className="demo-empty">
                Os próximos movimentos ficarão registrados aqui.
              </p>
            ) : (
              <Pager items={data.history}>
                {(events) =>
                  events.map((event, index) => (
                    <div className={ui.line} key={index}>
                      <strong>{event.title}</strong>
                      <span className="demo-muted">
                        {event.role} · {stamp(event.time)}
                      </span>
                    </div>
                  ))
                }
              </Pager>
            )}
          </section>
        ) : (
          <Accounts {...screen} tab={tab} />
        )}
      </div>
    </>
  );
}

function Counter({ data, role, run, go, sale }: Screen & { sale: boolean }) {
  const products = data.products.filter((p) => p.active);
  const partners = data.partners.filter((p) => p.active && p.supplier !== sale);
  const [productId, selectProduct] = useState(
    products.find((p) => p.id === 1)?.id ?? products[0]?.id,
  );
  const [partnerId, selectPartner] = useState(partners[0]?.id);
  const [quantity, setQuantity] = useState(sale ? "2" : "6");
  const [days, setDays] = useState("30");
  const [receipt, setReceipt] = useState<Entry>();
  const [error, setError] = useState("");
  const { guided } = useDemo();
  const product = products.find((p) => p.id === productId);
  const unitPrice = product ? (sale ? product.price : product.cost) : 0;
  const units = Number(quantity);
  const title = sale ? "Ponto de venda" : "Entrada de compra";
  const term = sale ? "receber" : "pagar";
  const account = totals(data.ledger);
  const history = data.ledger.filter(
    (e) =>
      !e.canceled &&
      e.kind === (sale ? "Venda" : "Compra") &&
      (role !== "Vendedor" || e.operator === role),
  );
  const hasFinancialAccess = role === "Administrador";
  const kind = sale ? "Venda" : "Compra";
  if (!product || !partners.length)
    return (
      <div className="demo-card demo-stack">
        <h2>{title}</h2>
        <p>
          {!product
            ? "Ative um produto no Estoque."
            : "Cadastre ou ative um " + (sale ? "cliente." : "fornecedor.")}
        </p>
        {!product && role === "Vendedor" ? (
          <p>Troque para o perfil Estoque para atualizar os produtos.</p>
        ) : (
          <button
            className="demo-btn"
            onClick={() =>
              go(!product ? "Estoque" : sale ? "Clientes" : "Fornecedores")
            }
          >
            Abrir cadastro
          </button>
        )}
      </div>
    );
  const before = receipt
    ? product.stock - receipt.units * (sale ? -1 : 1)
    : product.stock;
  const after = product.stock;

  return (
    <>
      <div className={ui.counter}>
        {receipt ? (
          <section className="demo-card demo-stack" role="status">
            <div className={ui.heading}>
              <CircleCheck size={23} />
              <h2>
                {kind} #{receipt.id} registrada
              </h2>
            </div>
            <p>
              {receipt.units} un. de <strong>{product.name}</strong> ·{" "}
              {partners.find((p) => p.id === partnerId)?.name}
            </p>
            <div className={ui.receipt}>
              <span>Conta a {term}</span>
              <strong>{money(receipt.total)}</strong>
              <small>Vencimento em {dateBR(receipt.due)}</small>
            </div>
            <div className={ui.stock}>
              Estoque{" "}
              <strong>
                {before} → {after} un.
              </strong>
            </div>
            {after <= product.minimum && (
              <div className={ui.warning}>
                <TriangleAlert size={17} /> Estoque no mínimo ou abaixo · limite{" "}
                {product.minimum} un.
              </div>
            )}
            <p className="demo-muted">
              O caixa não mudou. A {sale ? "entrada" : "saída"} só ocorre após a
              baixa.
            </p>
            <div className="demo-row">
              <button
                className="demo-btn primary"
                onClick={() => go("Financeiro")}
              >
                Ver no financeiro <ArrowRight size={16} />
              </button>
              <button
                className="demo-btn"
                onClick={() => setReceipt(undefined)}
              >
                Nova {sale ? "venda" : "compra"}
              </button>
            </div>
          </section>
        ) : (
          <form
            className="demo-card demo-stack"
            onSubmit={(e) => {
              e.preventDefault();
              try {
                const updated = run({
                  kind,
                  product: productId,
                  partner: partnerId,
                  units,
                  days: +days,
                });
                setError("");
                setReceipt(updated.ledger[0]);
              } catch (cause) {
                setError((cause as Error).message);
              }
            }}
          >
            <div className={ui.footer}>
              <div className={ui.heading}>
                {sale ? <ShoppingCart size={21} /> : <Package size={21} />}
                <h2>{title}</h2>
              </div>
              <span className="demo-badge">A prazo</span>
            </div>
            {guided && !sale && (
              <p className="demo-muted">
                Registre a reposição para atualizar o estoque e as contas a
                pagar.
              </p>
            )}
            <label>
              Produto
              <select
                value={productId}
                onChange={(e) => {
                  selectProduct(+e.target.value);
                  setError("");
                }}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <div className={ui.stock}>
              <span>
                <Package size={16} /> {product.stock} em estoque
              </span>
              <span>Mínimo {product.minimum} un.</span>
            </div>
            <label>
              {sale ? "Cliente" : "Fornecedor"}
              <select
                value={partnerId}
                onChange={(e) => selectPartner(+e.target.value)}
              >
                {partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <div className={ui.fields}>
              <label>
                Quantidade
                <input
                  required
                  type="number"
                  min={1}
                  max={99999}
                  inputMode="numeric"
                  value={quantity}
                  onChange={(e) => {
                    setQuantity(e.target.value);
                    setError("");
                  }}
                />
              </label>
              <label>
                Vencimento
                <select value={days} onChange={(e) => setDays(e.target.value)}>
                  {[7, 15, 30, 45, 60].map((n) => (
                    <option key={n} value={n}>
                      {n} dias
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className={ui.footer}>
              <span className="demo-muted">
                {units} × {money(unitPrice)}
              </span>
              <strong className={ui.amount}>{money(units * unitPrice)}</strong>
            </div>
            <ErrorBox message={error} />
            <button className="demo-btn primary" disabled={units < 1}>
              {sale ? "Confirmar venda" : "Registrar compra"}{" "}
              <ArrowRight size={17} />
            </button>
          </form>
        )}
        <div className="demo-stack">
          <section className={"demo-card " + ui.chart}>
            <div className={ui.footer}>
              <h3>{sale ? "Vendas" : "Compras"} na semana</h3>
              <span>7 dias</span>
            </div>
            <strong className={ui.big}>
              {money(history.reduce((sum, entry) => sum + entry.total, 0))}
            </strong>
            <Chart entries={history} />
          </section>
          <section className="demo-card demo-stack">
            <div className={ui.footer}>
              <h3>{receipt ? "Após a operação" : "Posição atual"}</h3>
              <Clock3 size={18} aria-hidden />
            </div>
            {hasFinancialAccess ? (
              <>
                <div className={ui.footer}>
                  <span className={ui.heading}>
                    <ArrowUpRight size={18} /> A {term}
                  </span>
                  <strong>
                    {money(sale ? account.receivable : account.payable)}
                  </strong>
                </div>
                <div className={ui.footer}>
                  <span>Saldo em caixa</span>
                  <strong>{money(account.cash)}</strong>
                </div>
              </>
            ) : (
              <div className={ui.footer}>
                <span>Operações ativas</span>
                <strong>{history.length}</strong>
              </div>
            )}
            <div className={ui.footer}>
              <span>Estoque de {product.name}</span>
              <strong>{product.stock} un.</strong>
            </div>
            {product.stock <= product.minimum && (
              <div className={ui.warning}>
                <TriangleAlert size={17} /> Reposição necessária
              </div>
            )}
          </section>
        </div>
      </div>
      <section className="demo-card">
        <h3>{sale ? "Últimas vendas" : "Últimas compras"}</h3>
        {history.slice(0, 4).map((entry) => (
          <div className={ui.line} key={entry.id}>
            <div>
              <strong>
                #{entry.id} · {entry.description}
              </strong>
              <div className="demo-muted">
                {stamp(entry.issued)} · {entry.units} un.
              </div>
            </div>
            <strong>{money(entry.total)}</strong>
          </div>
        ))}
      </section>
    </>
  );
}

function Chart({ entries }: { entries: Entry[] }) {
  const [now] = useState(() => Date.now());
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = dayKey(now, i - 6);
    const total = entries
      .filter((e) => dayKey(e.issued) === day)
      .reduce((sum, e) => sum + e.total, 0);
    return { day: dateBR(day).slice(0, 5), total };
  });
  const max = Math.max(1, ...week.map((d) => d.total));
  const points = week.map((d, i) => ({
    x: 20 + i * 60,
    y: 102 - (d.total / max) * 88,
  }));
  const line = points.map((p) => p.x + "," + p.y).join(" ");
  return (
    <svg
      className={ui.graph}
      role="img"
      viewBox="0 0 400 140"
      aria-label={week.map((d) => d.day + " " + money(d.total)).join(", ")}
    >
      <defs>
        <linearGradient id="venda" x2="0" y2="1">
          <stop stopColor="#43dfff" stopOpacity=".45" />
          <stop offset="1" stopColor="#43dfff" stopOpacity=".02" />
        </linearGradient>
      </defs>
      {[14, 44, 74, 104].map((y) => (
        <line
          key={y}
          x1="20"
          y1={y}
          x2="380"
          y2={y}
          stroke="#ffffff35"
          strokeDasharray="4 4"
        />
      ))}
      <polygon points={"20,106 " + line + " 380,106"} fill="url(#venda)" />
      <polyline
        points={line}
        stroke="#66eaff"
        strokeWidth="3"
        strokeLinejoin="round"
        fill="none"
      />
      {points.map(({ x, y }, i) => (
        <g key={x}>
          <circle
            cx={x}
            cy={y}
            r="4"
            fill="#082753"
            stroke="#9ff1ff"
            strokeWidth="2"
          >
            <title>{money(week[i].total)}</title>
          </circle>
          <text x={x} y={131} fill="#ebf7ff" fontSize={13} textAnchor="middle">
            {week[i].day}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Dashboard({ data, go }: Screen) {
  const summary = totals(data.ledger);
  const open = data.ledger
    .filter((e) => !e.canceled && !e.paid)
    .sort((a, b) => a.due.localeCompare(b.due));
  const [today] = useState(() => dayKey(Date.now()));
  const flow = data.ledger
    .filter((e) => e.paid && !e.canceled)
    .sort((a, b) => b.paid! - a.paid!);
  return (
    <>
      <Stats
        items={[
          { label: "Vendas", value: money(summary.sales) },
          { label: "Caixa", value: money(summary.cash) },
          { label: "A receber", value: money(summary.receivable) },
          { label: "A pagar", value: money(summary.payable) },
        ]}
      />
      <div className="demo-grid">
        <section className={"demo-card " + ui.chart}>
          <h2>Vendas em 7 dias</h2>
          <Chart
            entries={data.ledger.filter(
              (e) => !e.canceled && e.kind === "Venda",
            )}
          />
        </section>
        <section className="demo-card">
          <div className={ui.footer}>
            <h2>Vencimentos</h2>
            <button className="demo-btn" onClick={() => go("Financeiro")}>
              Contas <ArrowRight size={15} />
            </button>
          </div>
          {open.length ? (
            open.slice(0, 4).map((e) => (
              <div key={e.id} className={ui.line}>
                <span>
                  #{e.id} · {dateBR(e.due)}{" "}
                  {e.due < today && <b className={ui.late}>Vencida</b>}
                </span>
                <strong>
                  {e.kind === "Venda" ? "+" : "−"} {money(e.total)}
                </strong>
              </div>
            ))
          ) : (
            <p className="demo-empty">Todas as contas em dia.</p>
          )}
        </section>
      </div>
      <section className="demo-card">
        <h2>Fluxo de caixa</h2>
        <p className="demo-muted">
          Entradas {money(summary.income)} · Saídas {money(summary.expense)}
        </p>
        <Pager items={flow}>
          {(rows) =>
            rows.map((e) => (
              <div className={ui.line} key={e.id}>
                <div className={ui.heading}>
                  {e.kind === "Venda" ? (
                    <ArrowUpRight size={18} />
                  ) : (
                    <ArrowDownRight size={18} />
                  )}
                  <span>
                    {e.kind === "Venda" ? "Entrada" : "Saída"} #{e.id} ·{" "}
                    {stamp(e.paid!)}
                  </span>
                </div>
                <strong>{money(e.total)}</strong>
              </div>
            ))
          }
        </Pager>
      </section>
    </>
  );
}
