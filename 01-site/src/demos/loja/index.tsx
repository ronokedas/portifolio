"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Coffee,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { Modal, ModuleNav, money, useDemo, useDemoState } from "@/demos/shared";
import { contains, stamp } from "../gestao/comercio";
import {
  Confirm,
  ErrorBox,
  Pager,
  SearchBox,
  Select,
} from "../gestao/controles";
import ui from "../gestao/painel.module.css";
import {
  amount,
  cartLines,
  categories,
  changeShop,
  initialShop,
  PIX_URL,
  type Action,
  type Shop,
} from "./regras";
import { Inventory } from "./estoque";
import { Orders, Panel } from "./pedidos";
import css from "./loja.module.css";

export type Screen = {
  data: Shop;
  role: string;
  run: (action: Action) => Shop;
  go: (tab: string) => void;
};

const modules: Record<string, string[]> = {
  Comprador: ["Catálogo", "Carrinho", "Meus pedidos"],
  Lojista: ["Pedidos", "Painel", "Estoque", "Histórico"],
  Expedição: ["Pedidos"],
  Administrador: [
    "Painel",
    "Pedidos",
    "Estoque",
    "Histórico",
    "Catálogo",
    "Carrinho",
    "Meus pedidos",
  ],
};

export default function Store({ role }: { role: string }) {
  const [data, save] = useDemoState<Shop>(() => initialShop());
  const { complete } = useDemo();
  function run(action: Action) {
    const next = changeShop(data, role, action);
    save(next);
    if (action.kind === "Pix") complete();
    return next;
  }
  return <Workspace key={role} data={data} run={run} role={role} />;
}

function Workspace(props: Omit<Screen, "go">) {
  const { role, data } = props;
  const items = modules[role] || [];
  const [tab, selectTab] = useState(items[0]);
  function go(value: string) {
    if (items.includes(value)) {
      selectTab(value);
      window.scrollTo(0, 0);
    }
  }
  const screen = { ...props, go };
  return (
    <>
      <ModuleNav items={items} active={tab} onChange={go} />
      <div className="demo-stack" key={tab}>
        {tab === "Catálogo" ? (
          <Catalog {...screen} />
        ) : tab === "Carrinho" ? (
          <Cart {...screen} />
        ) : tab === "Painel" ? (
          <Panel {...screen} />
        ) : tab === "Estoque" ? (
          <Inventory {...screen} />
        ) : tab === "Histórico" ? (
          <section className="demo-card demo-stack">
            <h2>Histórico da loja</h2>
            {data.history.length ? (
              <Pager items={data.history}>
                {(rows) =>
                  rows.map((event, index) => (
                    <div key={index} className={ui.line}>
                      <strong>{event.text}</strong>
                      <span className="demo-muted">
                        {event.role} · {stamp(event.time)}
                      </span>
                    </div>
                  ))
                }
              </Pager>
            ) : (
              <p className="demo-empty">As ações da sessão aparecerão aqui.</p>
            )}
          </section>
        ) : (
          <Orders {...screen} mine={tab === "Meus pedidos"} />
        )}
      </div>
    </>
  );
}

function Art({ art }: { art: string }) {
  const cup = ["lago", "duna", "par"].includes(art);
  return (
    <div className={css.art} data-kind={art} aria-hidden>
      <div className={cup ? css.cup : css.bag}>
        {cup ? null : (
          <span>
            ORLA<small>CAFÉS</small>
          </span>
        )}
      </div>
      {art === "duo" && (
        <div className={css.bag}>
          <span>
            ORLA<small>CAFÉS</small>
          </span>
        </div>
      )}
      {art === "par" && <div className={css.cup} />}
    </div>
  );
}

function Catalog(props: Screen) {
  const { data, run, go } = props;
  const [query, search] = useState("");
  const [order, sort] = useState("Destaques");
  const [category, filter] = useState("");
  const { toast } = useDemo();
  const rows = data.products
    .filter(
      (p) =>
        p.active &&
        (!category || p.category === category) &&
        contains(p.name + " " + p.detail, query),
    )
    .sort((a, b) =>
      order === "Menor preço"
        ? a.price - b.price
        : order === "Nome"
          ? a.name.localeCompare(b.name, "pt-BR")
          : 0,
    );
  const count = data.cart.reduce((n, item) => n + item.units, 0);
  return (
    <div className={css.catalog}>
      <section className="demo-stack">
        <div className={ui.footer}>
          <div className={css.brand}>
            <Coffee size={23} />
            <h2>Orla Cafés</h2>
          </div>
          <button
            className={"demo-btn " + css.cartLink}
            onClick={() => go("Carrinho")}
          >
            <ShoppingBag size={16} />
            Ver carrinho ({count})
          </button>
        </div>
        <div className={ui.filters}>
          <SearchBox
            query={query}
            onChange={search}
            placeholder="Buscar no catálogo"
          />
          <Select
            label="Ordenar"
            value={order}
            setValue={sort}
            options={["Destaques", "Nome", "Menor preço"]}
          />
        </div>
        <div className={css.categories} role="group" aria-label="Categorias">
          {["", ...categories].map((key) => (
            <button
              key={key}
              aria-pressed={category === key}
              onClick={() => filter(key)}
            >
              {key || "Todos"}
            </button>
          ))}
        </div>
        <Pager key={query + category + order} items={rows}>
          {(products) => (
            <div className={css.products}>
              {products.map((p) => {
                const inCart =
                  data.cart.find((line) => line.id === p.id)?.units ?? 0;
                return (
                  <article className={css.product} key={p.id}>
                    <Art art={p.art} />
                    <div className={css.productText}>
                      <h3>{p.name}</h3>
                      <span className="demo-muted">{p.detail}</span>
                      <div className={ui.footer}>
                        <strong>{money(p.price)}</strong>
                        <small>{p.stock ? p.stock + " un." : "Esgotado"}</small>
                      </div>
                      <button
                        className="demo-btn"
                        disabled={inCart >= p.stock}
                        aria-label={"Adicionar " + p.name}
                        onClick={() => {
                          try {
                            run({
                              kind: "Carrinho",
                              id: p.id,
                              units: inCart + 1,
                            });
                            toast(
                              p.name +
                                " no carrinho · " +
                                (inCart + 1) +
                                " un.",
                            );
                          } catch (cause) {
                            toast((cause as Error).message);
                          }
                        }}
                      >
                        {inCart < p.stock ? (
                          <>
                            <Plus size={15} />
                            Adicionar
                          </>
                        ) : p.stock ? (
                          "Limite atingido"
                        ) : (
                          "Indisponível"
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </Pager>
      </section>
      <Cart {...props} side />
    </div>
  );
}

function Cart({ data, go, run, side = false }: Screen & { side?: boolean }) {
  const [dialog, show] = useState<"checkout" | "restore">();
  const [message, setMessage] = useState("");
  const [delivery, deliver] = useState("Entrega local");
  const { toast } = useDemo();
  const lines = cartLines(data);
  const total = amount(lines);
  const unavailable = lines.some((p) => !p.active || p.stock < p.units);
  function close() {
    show(undefined);
    setMessage("");
  }
  function apply(action: Action) {
    try {
      run(action);
      close();
      if (action.kind === "Pix") go("Meus pedidos");
      if (action.kind === "Restaurar")
        toast("Itens disponíveis do exemplo restaurados.");
      if (action.kind === "Carrinho" && action.units === 0)
        toast("Produto removido.");
    } catch (cause) {
      setMessage((cause as Error).message);
    }
  }
  return (
    <section className={"demo-card demo-stack " + (side ? css.sidebar : "")}>
      <div className={ui.footer}>
        <h2>Seu carrinho</h2>
        <ShoppingBag size={21} aria-hidden />
      </div>
      {!lines.length && (
        <div className="demo-empty">Seu carrinho está vazio.</div>
      )}
      {lines.map((p) => {
        function update(units: number) {
          apply({ kind: "Carrinho", id: p.id, units });
        }
        return (
          <div className={css.cartRow} key={p.id}>
            <div className={ui.footer}>
              <strong>{p.name}</strong>
              <span>{money(p.units * p.price)}</span>
            </div>
            <div className={ui.footer}>
              <div className={css.stepper}>
                <button
                  disabled={p.units <= 1}
                  onClick={() => update(p.units - 1)}
                  aria-label={"Diminuir " + p.name}
                >
                  <Minus size={15} />
                </button>
                <strong>{p.units}</strong>
                <button
                  disabled={p.units >= p.stock || !p.active}
                  onClick={() => update(p.units + 1)}
                  aria-label={"Aumentar " + p.name}
                >
                  <Plus size={15} />
                </button>
              </div>
              <button
                className={css.remove}
                onClick={() => update(0)}
                aria-label={"Remover " + p.name}
              >
                <Trash2 size={16} />
                Remover
              </button>
            </div>
            {(!p.active || p.stock < p.units) && (
              <p className={ui.error}>Indisponível. Remova para continuar.</p>
            )}
          </div>
        );
      })}
      <div className={ui.footer} aria-live="polite">
        Total<strong className={ui.amount}>{money(total)}</strong>
      </div>
      {!dialog && <ErrorBox message={message} />}
      <button
        disabled={!lines.length || unavailable}
        className="demo-btn primary"
        onClick={() => show("checkout")}
      >
        Finalizar pedido <ArrowRight size={16} />
      </button>
      <button className={css.restore} onClick={() => show("restore")}>
        <RotateCcw size={15} />
        Restaurar carrinho
      </button>
      {!side && (
        <button className="demo-btn" onClick={() => go("Catálogo")}>
          Continuar comprando
        </button>
      )}
      {dialog === "restore" && (
        <Confirm
          title="Restaurar carrinho?"
          button="Confirmar restauração"
          message={message}
          onClose={close}
          onConfirm={() => apply({ kind: "Restaurar" })}
        >
          <p>
            O carrinho atual será substituído pelos itens disponíveis do
            exemplo. Os pedidos anteriores serão preservados.
          </p>
        </Confirm>
      )}
      {dialog === "checkout" && (
        <Modal title="Finalizar pedido" onClose={close}>
          <div className="demo-stack">
            <div>
              {lines.map((line) => (
                <div className={ui.footer} key={line.id}>
                  <span>
                    {line.units} × {line.name}
                  </span>
                  <span>{money(line.units * line.price)}</span>
                </div>
              ))}
              <div className={ui.footer}>
                <strong>Total</strong>
                <strong>{money(total)}</strong>
              </div>
            </div>
            <label>
              Entrega para Lia Ramos · exemplo
              <select
                value={delivery}
                onChange={(e) => deliver(e.target.value)}
              >
                <option>Entrega local</option>
                <option>Retirada na loja</option>
              </select>
            </label>
            <div className={css.qr}>
              <PixCode />
              <div>
                <strong>Pix fictício — não pagável</strong>
                <p>
                  O QR abre apenas uma explicação. Confirme aqui para simular o
                  pedido.
                </p>
              </div>
            </div>
            <ErrorBox message={message} />
            <button
              className="demo-btn primary"
              onClick={() =>
                apply({ kind: "Pix", ticket: data.checkout, delivery })
              }
            >
              Confirmar Pix simulado
            </button>
            <button className="demo-btn" onClick={close}>
              Revisar carrinho
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}

function PixCode() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [error, fail] = useState(false);
  useEffect(() => {
    const canvas = ref.current;
    if (canvas)
      void import("qrcode")
        .then((qr) =>
          qr.default.toCanvas(canvas, PIX_URL, {
            margin: 4,
            scale: 8,
            errorCorrectionLevel: "M",
          }),
        )
        .catch(() => fail(true));
  }, []);
  return error ? (
    <span role="alert">QR indisponível.</span>
  ) : (
    <canvas
      ref={ref}
      role="img"
      aria-label="QR da página de simulação do Pix"
      width={360}
      height={360}
    />
  );
}
