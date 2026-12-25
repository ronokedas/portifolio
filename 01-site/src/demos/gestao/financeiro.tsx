import { useState } from "react";
import { CircleCheck, Download, Printer } from "lucide-react";
import { money, Stats, useDemo } from "@/demos/shared";
import { csv, dateBR, dayKey, stamp } from "./comercio";
import { Confirm, download, Pager, SearchBox, Select } from "./controles";
import { accountStatus, filtered, report, totals, type Entry } from "./regras";
import type { Screen } from "./index";
import ui from "./painel.module.css";

type Operation = { kind: "Baixa" | "Estorno" | "Cancelamento"; item: Entry };

export function Accounts({ data, tab, role, run }: Screen & { tab: string }) {
  const reports = tab === "Relatórios";
  const seller = role === "Vendedor";
  const [now] = useState(() => Date.now());
  const today = dayKey(now);
  const [query, search] = useState("");
  const [type, changeType] = useState("");
  const [status, filter] = useState("");
  const [order, sort] = useState("Mais recentes");
  const [period, pickPeriod] = useState("");
  const [operation, ask] = useState<Operation>();
  const [message, setMessage] = useState("");
  const { toast } = useDemo();
  function close() {
    ask(undefined);
    setMessage("");
  }
  const rows = filtered(data, query, seller ? "Venda" : type, status, today)
    .filter(
      (e) =>
        (!seller || e.operator === role) &&
        (!period ||
          dayKey(e.issued) >= dayKey(now, period === "Hoje" ? 0 : -2)),
    )
    .sort((a, b) =>
      order === "Vencimento"
        ? a.due.localeCompare(b.due)
        : order === "Maior valor"
          ? b.total - a.total
          : b.id - a.id,
    );
  const sums = totals(rows);
  const table = reports ? report(data, rows, today) : [];
  const title = reports
    ? "Relatório financeiro"
    : seller
      ? "Minhas vendas"
      : "Contas a receber e a pagar";
  return (
    <>
      <section className="demo-card demo-stack">
        <div className={ui.footer}>
          <h2>{title}</h2>
          {reports && (
            <div className="demo-row">
              <button
                className="demo-btn"
                onClick={() =>
                  download(csv(table), "4d-gestao-" + today + ".csv")
                }
              >
                <Download size={15} />
                Baixar CSV
              </button>
              <button
                className="demo-btn primary"
                onClick={() => window.print()}
              >
                <Printer size={15} />
                Imprimir / Salvar PDF
              </button>
            </div>
          )}
        </div>
        <div className={ui.filters}>
          <SearchBox
            query={query}
            onChange={search}
            placeholder="Buscar por nº, nome ou produto"
          />
          {!seller && (
            <Select
              label="Tipo"
              value={type}
              setValue={changeType}
              options={["Venda", "Compra"]}
              all="Tipo"
            />
          )}
          <Select
            label="Situação"
            value={status}
            setValue={filter}
            all="Situação"
            options={["Em aberto", "Vencida", "Quitada", "Cancelada"]}
          />
          <Select
            label="Emissão"
            value={period}
            setValue={pickPeriod}
            all="Emissão"
            options={["Hoje", "Últimos 3 dias"]}
          />
          <Select
            label="Ordenar"
            value={order}
            setValue={sort}
            options={["Mais recentes", "Vencimento", "Maior valor"]}
          />
        </div>
        {reports && (
          <p className="demo-muted">
            A exportação inclui todas as páginas filtradas. No diálogo de
            impressão, selecione “Salvar como PDF”.
          </p>
        )}
      </section>
      {!seller && (
        <Stats
          items={[
            {
              label: "A receber",
              value: money(sums.receivable),
              hint: "Vendas " + money(sums.sales),
            },
            {
              label: "A pagar",
              value: money(sums.payable),
              hint: "Compras " + money(sums.purchases),
            },
            {
              label: "Caixa",
              value: money(sums.cash),
              hint:
                "Entradas " +
                money(sums.income) +
                " · Saídas " +
                money(sums.expense),
            },
          ]}
        />
      )}
      <section className="demo-card">
        <div className={ui.footer}>
          <h3>Movimentos · {rows.length}</h3>
          <small className="demo-muted">Totais sem cancelamentos</small>
        </div>
        <Pager
          key={JSON.stringify([query, type, status, period, order])}
          items={rows}
        >
          {(entries) =>
            entries.map((item) => {
              const state = accountStatus(item, today);
              return (
                <article className={ui.line} key={item.id}>
                  <div className={ui.grow}>
                    <strong>
                      {item.kind} #{item.id} ·{" "}
                      {data.partners.find((p) => p.id === item.partner)?.name}
                    </strong>
                    <div className="demo-muted">
                      {item.units} × {item.description}
                    </div>
                    <div className="demo-muted">
                      {stamp(item.issued)} · {item.operator}
                    </div>
                  </div>
                  <div>
                    <strong>{money(item.total)}</strong>
                    <div className="demo-muted">
                      {item.paid
                        ? "Baixa " + stamp(item.paid)
                        : "Venc. " + dateBR(item.due)}
                    </div>
                  </div>
                  <span
                    className={state === "Vencida" ? ui.late : "demo-badge"}
                  >
                    {item.paid && <CircleCheck size={15} />}
                    {state}
                  </span>
                  {!reports && !seller && !item.canceled && (
                    <div className="demo-row">
                      {item.paid ? (
                        <button
                          className="demo-btn"
                          onClick={() => ask({ kind: "Estorno", item })}
                        >
                          Estornar baixa
                        </button>
                      ) : (
                        <>
                          <button
                            className="demo-btn"
                            onClick={() => ask({ kind: "Baixa", item })}
                          >
                            Dar baixa
                          </button>
                          <button
                            className="demo-btn danger"
                            onClick={() => ask({ kind: "Cancelamento", item })}
                          >
                            Cancelar
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </article>
              );
            })
          }
        </Pager>
      </section>
      {reports && (
        <section className={ui.print}>
          <h2>4D Gestão · Relatório financeiro</h2>
          <p>
            Simulação com dados fictícios · {dateBR(today)} · {rows.length}{" "}
            movimentos
          </p>
          <p>
            {[
              type || "Todos os tipos",
              status || "Todas as situações",
              period || "Todas as datas",
              query,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <table>
            <thead>
              <tr>
                {table[0].map((header) => (
                  <th key={header}>{header}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.slice(1).map((row, i) => (
                <tr key={i} className={i >= rows.length ? ui.sum : undefined}>
                  {row.map((value, j) => (
                    <td key={j}>{value}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Os totais desconsideram movimentos cancelados. Valores em reais.
          </p>
        </section>
      )}
      {operation && (
        <Confirm
          title={
            operation.kind +
            " · " +
            operation.item.kind +
            " #" +
            operation.item.id
          }
          button={"Confirmar " + operation.kind.toLowerCase()}
          message={message}
          danger={operation.kind !== "Baixa"}
          onClose={close}
          onConfirm={() => {
            try {
              const result = run({
                kind: operation.kind,
                id: operation.item.id,
              });
              close();
              toast(
                operation.kind +
                  " registrada. Saldo em caixa " +
                  money(totals(result.ledger).cash) +
                  ".",
              );
            } catch (cause) {
              setMessage((cause as Error).message);
            }
          }}
        >
          <p>
            <strong>{money(operation.item.total)}</strong> ·{" "}
            {operation.item.description}
          </p>
          <p>
            {operation.kind === "Cancelamento"
              ? "O estoque será revertido e a conta será cancelada."
              : operation.kind === "Estorno"
                ? "O valor será revertido no caixa e a conta ficará pendente."
                : operation.item.kind === "Venda"
                  ? "Registrar a entrada no caixa?"
                  : "Registrar a saída do caixa?"}
          </p>
        </Confirm>
      )}
    </>
  );
}
