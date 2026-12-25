import { useState } from "react";
import {
  ArrowRight,
  Bell,
  Check,
  CircleCheck,
  Package,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { Bars, money, Stats, useDemo } from "@/demos/shared";
import { contains, stamp } from "../gestao/comercio";
import { Confirm, Pager, SearchBox, Select } from "../gestao/controles";
import ui from "../gestao/painel.module.css";
import { amount, canCancel, stages, type Order, type Stage } from "./regras";
import type { Screen } from "./index";
import css from "./loja.module.css";

const effects = [ShoppingBag, Package, Truck, CircleCheck];
const work: Partial<Record<Stage, string>> = {
  Pago: "Separar pedido",
  "Em separação": "Enviar pedido",
  "Em transporte": "Marcar como entregue",
};

export function Panel({ data, go }: Screen) {
  const active = data.orders.filter((o) => o.status !== "Cancelado");
  const gross = active.reduce((sum, o) => sum + amount(o.lines), 0);
  const lowStock = data.products.filter((p) => p.active && p.stock <= 2);
  return (
    <>
      <Stats
        items={[
          { label: "Pedidos válidos", value: active.length },
          { label: "Vendas", value: money(gross) },
          {
            label: "Em aberto",
            value: active.filter((o) => o.status !== "Entregue").length,
          },
          {
            label: "Estoque baixo",
            value: lowStock.length,
            hint: "Até 2 unidades",
          },
        ]}
      />
      <div className="demo-grid">
        <section className="demo-card demo-stack">
          <div className={ui.footer}>
            <h2>Pedidos por etapa</h2>
            <button className="demo-btn" onClick={() => go("Pedidos")}>
              Pedidos <ArrowRight size={15} />
            </button>
          </div>
          <Bars
            items={[...stages, "Cancelado"].map((label) => ({
              label,
              value: data.orders.filter((o) => o.status === label).length,
            }))}
          />
        </section>
        <section className="demo-card demo-stack">
          <div className={ui.footer}>
            <h2>Estoque em atenção</h2>
            <button className="demo-btn" onClick={() => go("Estoque")}>
              Estoque <ArrowRight size={15} />
            </button>
          </div>
          {lowStock.length ? (
            lowStock.map((item) => (
              <div className={ui.footer} key={item.id}>
                <span>{item.name}</span>
                <strong className={ui.late}>{item.stock} un.</strong>
              </div>
            ))
          ) : (
            <p className="demo-empty">Nenhum produto em falta.</p>
          )}
        </section>
      </div>
      <section className="demo-card demo-stack">
        <h2>Avisos simulados · {data.notifications.length}</h2>
        {data.notifications.length ? (
          <Pager items={data.notifications}>
            {(ids) =>
              ids.map((id) => {
                const order = data.orders.find((o) => o.id === id)!;
                return (
                  <div className={ui.footer} key={id}>
                    <strong className={ui.heading}>
                      <Bell size={16} />
                      Novo pedido #{id} · Pix simulado
                    </strong>
                    <span className="demo-muted">
                      {stamp(order.events[0].time)} ·{" "}
                      {money(amount(order.lines))}
                    </span>
                  </div>
                );
              })
            }
          </Pager>
        ) : (
          <p className="demo-empty">
            Confirme um Pix no perfil Comprador para gerar um aviso nesta
            sessão.
          </p>
        )}
      </section>
    </>
  );
}

function Timeline({ order }: { order: Order }) {
  if (order.status === "Cancelado")
    return <p className={ui.warning}>Pedido cancelado · estoque reposto</p>;
  return (
    <ol className={css.steps}>
      {stages.map((stage, i) => {
        const event = order.events[i];
        const Icon = effects[i];
        return (
          <li
            key={stage}
            className={event ? css.done : undefined}
            aria-current={order.status === stage ? "step" : undefined}
          >
            <span>
              {event && order.status !== stage ? (
                <Check size={16} />
              ) : (
                <Icon size={17} />
              )}
            </span>
            <div>
              <strong>{stage}</strong>
              {event && <small>{stamp(event.time)}</small>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function Orders({
  data,
  role,
  go,
  run,
  mine,
}: Screen & { mine: boolean }) {
  const { setRole, toast } = useDemo();
  const [query, search] = useState("");
  const [order, sort] = useState("Mais recentes");
  const [status, filter] = useState("");
  const [cancel, setCancel] = useState<Order>();
  const [blocked, setBlocked] = useState<{
    id: number;
    message: string;
    required: string;
  }>();
  const [message, setMessage] = useState("");
  const packing = role === "Expedição";
  const visible = data.orders.filter((o) =>
    mine ? o.mine : !packing || o.status !== "Cancelado",
  );
  const rows = visible
    .filter(
      (o) =>
        (!status || o.status === status) &&
        contains(
          [o.id, o.buyer, ...o.lines.map((p) => p.name)].join(" "),
          query,
        ),
    )
    .sort((a, b) =>
      order === "Maior valor"
        ? amount(b.lines) - amount(a.lines)
        : order === "Mais antigos"
          ? a.events[0].time - b.events[0].time
          : b.events[0].time - a.events[0].time,
    );
  function advance(item: Order) {
    try {
      const next = run({ kind: "Avançar", id: item.id, status: item.status });
      setBlocked(undefined);
      toast(
        "Pedido #" +
          item.id +
          " · " +
          next.orders.find((o) => o.id === item.id)?.status,
      );
    } catch (cause) {
      setBlocked({
        id: item.id,
        message: (cause as Error).message,
        required: item.status === "Pago" ? "Lojista" : "Expedição",
      });
    }
  }
  function close() {
    setCancel(undefined);
    setMessage("");
  }
  if (mine && !visible.length)
    return (
      <section className="demo-card demo-stack">
        <h2>Meus pedidos</h2>
        <p>
          Nenhuma compra feita nesta sessão. Confirme o Pix fictício para
          acompanhar seu primeiro pedido.
        </p>
        <div>
          <button className="demo-btn primary" onClick={() => go("Catálogo")}>
            Abrir catálogo
          </button>
        </div>
      </section>
    );
  return (
    <>
      <section className="demo-card demo-stack">
        <div className={ui.footer}>
          <h2>
            {mine ? "Meus pedidos" : packing ? "Fila de expedição" : "Pedidos"}{" "}
            · {visible.length}
          </h2>
          {mine ? (
            <button className="demo-btn" onClick={() => setRole("Lojista")}>
              Ver como lojista <ArrowRight size={16} />
            </button>
          ) : (
            !packing && (
              <button className="demo-btn" onClick={() => go("Painel")}>
                <Bell size={16} />
                {data.notifications.length}{" "}
                {data.notifications.length === 1
                  ? "aviso simulado"
                  : "avisos simulados"}
              </button>
            )
          )}
        </div>
        <div className={ui.filters}>
          <SearchBox
            query={query}
            onChange={search}
            placeholder={
              mine
                ? "Buscar número ou produto"
                : "Buscar número, cliente ou produto"
            }
          />
          <Select
            label="Situação"
            value={status}
            setValue={filter}
            options={packing ? stages : [...stages, "Cancelado"]}
            all="Situação"
          />
          <Select
            label="Ordenar"
            value={order}
            setValue={sort}
            options={
              packing
                ? ["Mais recentes", "Mais antigos"]
                : ["Mais recentes", "Mais antigos", "Maior valor"]
            }
          />
        </div>
      </section>
      <Pager
        key={JSON.stringify([query, order, status])}
        items={rows}
        perPage={3}
      >
        {(entries) =>
          entries.map((item) => (
            <article className="demo-card demo-stack" key={item.id}>
              <div className={ui.footer}>
                <div>
                  <h3>
                    Pedido #{item.id} · {item.buyer}
                  </h3>
                  <p className="demo-muted">
                    {stamp(item.events[0].time)} · {item.delivery}
                  </p>
                </div>
                {!packing && (
                  <div>
                    <strong className={ui.amount}>
                      {money(amount(item.lines))}
                    </strong>
                    <p className="demo-muted">
                      {item.status === "Cancelado"
                        ? "Estorno simulado"
                        : "Pix simulado"}
                    </p>
                  </div>
                )}
              </div>
              <div className={css.lines}>
                {item.lines.map((line) => (
                  <div key={line.id} className={ui.footer}>
                    <span>
                      {line.units} × {line.name}
                    </span>
                    {mine ? (
                      <strong>{money(line.units * line.price)}</strong>
                    ) : (
                      <strong>
                        Estoque atual ·{" "}
                        {data.products.find((p) => p.id === line.id)?.stock} un.
                      </strong>
                    )}
                  </div>
                ))}
              </div>
              <Timeline order={item} />
              {item.mine && !packing && (
                <p className={css.notice}>
                  <Bell size={16} />1 aviso simulado ao lojista · 1 baixa de
                  estoque{item.status === "Cancelado" && " · 1 reposição"}
                </p>
              )}
              {blocked?.id === item.id && (
                <div role="alert" className={ui.warning}>
                  <div className={ui.footer}>
                    <span>{blocked.message}</span>
                    <button
                      className="demo-btn"
                      onClick={() => setRole(blocked.required)}
                    >
                      Trocar para {blocked.required}
                    </button>
                  </div>
                </div>
              )}
              {((!mine && work[item.status]) ||
                (canCancel(item) && !packing)) && (
                <div className="demo-row">
                  {!mine && work[item.status] && (
                    <button
                      className="demo-btn primary"
                      onClick={() => advance(item)}
                    >
                      {work[item.status]}
                    </button>
                  )}
                  {canCancel(item) && !packing && (
                    <button
                      className="demo-btn danger"
                      onClick={() => setCancel(item)}
                    >
                      Cancelar pedido
                    </button>
                  )}
                </div>
              )}
            </article>
          ))
        }
      </Pager>
      {cancel && (
        <Confirm
          title={"Cancelar pedido #" + cancel.id + "?"}
          message={message}
          button="Confirmar cancelamento"
          onClose={close}
          onConfirm={() => {
            try {
              run({ kind: "Cancelar", id: cancel.id, status: cancel.status });
              close();
              toast("Pedido cancelado. Estoque reposto.");
            } catch (cause) {
              setMessage((cause as Error).message);
            }
          }}
        >
          <p>
            Os itens voltarão ao estoque e o Pix de{" "}
            {money(amount(cancel.lines))} terá um estorno simulado.
          </p>
        </Confirm>
      )}
    </>
  );
}
