import { useState } from "react";
import { Package, Pencil, Plus, Trash2, TriangleAlert } from "lucide-react";
import { Modal, money, useDemo } from "@/demos/shared";
import { cents, contains } from "./comercio";
import {
  Confirm,
  ErrorBox,
  NameField,
  Pager,
  PriceField,
  SearchBox,
  Select,
  StatusField,
} from "./controles";
import type { Screen } from "./index";
import type { Action, Partner, Product } from "./regras";
import ui from "./painel.module.css";

type Record = Product | Partner;
type Dialog = { kind: "edit" | "remove" | "adjust"; item: Record };

export function Directory({ tab, data, run }: Screen & { tab: string }) {
  const [query, search] = useState("");
  const [order, sort] = useState("Cadastro");
  const [status, filter] = useState("");
  const [dialog, show] = useState<Dialog>();
  const [message, setMessage] = useState("");
  const { toast } = useDemo();
  const stock = tab === "Estoque";
  const supplier = tab === "Fornecedores";
  const label = stock ? "produto" : supplier ? "fornecedor" : "cliente";
  const blank: Record = stock
    ? { id: 0, name: "", stock: 0, price: 0, cost: 0, minimum: 1, active: true }
    : { id: 0, name: "", active: true, supplier };
  const items: Record[] = stock
    ? data.products
    : data.partners.filter((p) => p.supplier === supplier);
  const rows = items
    .filter(
      (p) =>
        contains(p.name + " " + p.id, query) &&
        (!status ||
          (status === "Reposição"
            ? "stock" in p && p.active && p.stock <= p.minimum
            : p.active === (status === "Ativo"))),
    )
    .sort((a, b) =>
      order === "Nome"
        ? a.name.localeCompare(b.name, "pt-BR")
        : order === "Menor estoque" && "stock" in a && "stock" in b
          ? a.stock - b.stock
          : 0,
    );
  function close() {
    show(undefined);
    setMessage("");
  }
  function save(build: () => Action) {
    try {
      const action = build();
      run(action);
      close();
      toast(
        action.kind.startsWith("Excluir")
          ? "Cadastro excluído."
          : action.kind === "Ajuste"
            ? "Estoque ajustado."
            : "Cadastro salvo.",
      );
    } catch (cause) {
      setMessage((cause as Error).message);
    }
  }
  const current = dialog?.item;
  return (
    <section className="demo-card demo-stack">
      <div className={ui.footer}>
        <h2>
          {tab} · {rows.length}
        </h2>
        <button
          className="demo-btn primary"
          onClick={() => show({ kind: "edit", item: blank })}
        >
          <Plus size={16} />
          Novo {label}
        </button>
      </div>
      <div className={ui.filters}>
        <SearchBox
          query={query}
          onChange={search}
          placeholder="Buscar por nome ou número"
        />
        <Select
          label="Situação"
          value={status}
          setValue={filter}
          all="Situação"
          options={
            stock ? ["Ativo", "Inativo", "Reposição"] : ["Ativo", "Inativo"]
          }
        />
        <Select
          label="Ordenar"
          value={order}
          setValue={sort}
          options={
            stock ? ["Cadastro", "Nome", "Menor estoque"] : ["Cadastro", "Nome"]
          }
        />
      </div>
      <Pager
        key={JSON.stringify([query, status, order, items.length])}
        items={rows}
      >
        {(entries) => (
          <div>
            {entries.map((item) => (
              <article className={ui.line} key={item.id}>
                <div className={ui.grow}>
                  <strong>{item.name}</strong>
                  <div className="demo-muted">
                    #{item.id} · {item.active ? "Ativo" : "Inativo"}
                    {"stock" in item && (
                      <>
                        {" "}
                        · {money(item.price)} · Custo {money(item.cost)}
                      </>
                    )}
                  </div>
                </div>
                {"stock" in item && (
                  <div className={ui.grow}>
                    <strong>
                      {item.stock} un. · Mínimo {item.minimum}
                    </strong>
                    {item.active && item.stock <= item.minimum && (
                      <div className={ui.late}>
                        <TriangleAlert size={14} /> Reposição
                      </div>
                    )}
                  </div>
                )}
                <div className="demo-row">
                  {"stock" in item && item.active && (
                    <button
                      className="demo-btn"
                      onClick={() => show({ kind: "adjust", item })}
                    >
                      <Package size={15} />
                      Ajustar
                    </button>
                  )}
                  <button
                    className="demo-btn"
                    onClick={() => show({ kind: "edit", item })}
                  >
                    <Pencil size={15} />
                    Editar
                  </button>
                  <button
                    className="demo-btn danger"
                    onClick={() => show({ kind: "remove", item })}
                  >
                    <Trash2 size={15} />
                    Excluir
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </Pager>
      {current && dialog.kind === "remove" && (
        <Confirm
          title={"Excluir " + label + "?"}
          message={message}
          button="Confirmar exclusão"
          onClose={close}
          onConfirm={() =>
            save(() => ({
              kind: stock ? "Excluir produto" : "Excluir contato",
              id: current.id,
            }))
          }
        >
          <p>
            Remover <strong>{current.name}</strong> desta simulação?
          </p>
        </Confirm>
      )}
      {current && dialog.kind === "adjust" && "stock" in current && (
        <Modal title="Ajustar estoque" onClose={close}>
          <form
            className="demo-stack"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              save(() => ({
                kind: "Ajuste",
                id: current.id,
                change:
                  Number(form.get("units")) * Number(form.get("direction")),
                reason: String(form.get("reason")),
              }));
            }}
          >
            <p>
              {current.name} · {current.stock} em estoque
            </p>
            <label>
              Movimento
              <select name="direction">
                <option value={1}>Entrada</option>
                <option value={-1}>Saída</option>
              </select>
            </label>
            <label>
              Quantidade
              <input
                type="number"
                min={1}
                max={99999}
                name="units"
                required
                defaultValue={1}
              />
            </label>
            <label>
              Motivo
              <input
                name="reason"
                required
                defaultValue="Inventário"
                maxLength={50}
              />
            </label>
            <p className="demo-muted">
              O ajuste não gera contas. Para registrar uma compra use o módulo
              Compras.
            </p>
            <ErrorBox message={message} />
            <button className="demo-btn primary">Confirmar ajuste</button>
          </form>
        </Modal>
      )}
      {current && dialog.kind === "edit" && (
        <Modal
          title={(current.id ? "Editar " : "Novo ") + label}
          onClose={close}
        >
          <form
            className="demo-stack"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              const fields = {
                name: String(form.get("name")),
                active: form.get("active") === "1",
              };
              save(() =>
                "stock" in current
                  ? {
                      kind: "Produto",
                      data: {
                        ...current,
                        ...fields,
                        stock: Number(form.get("stock")),
                        minimum: Number(form.get("minimum")),
                        price: cents(String(form.get("price"))),
                        cost: cents(String(form.get("cost"))),
                      },
                    }
                  : { kind: "Contato", data: { ...current, ...fields } },
              );
            }}
          >
            <NameField name={current.name} />
            {"stock" in current && (
              <>
                <div className={ui.fields}>
                  <PriceField value={current.price} />
                  <PriceField cost value={current.cost} />
                </div>
                <div className={ui.fields}>
                  {!current.id && (
                    <label>
                      Estoque inicial
                      <input
                        type="number"
                        min={0}
                        max={99999}
                        name="stock"
                        defaultValue={0}
                        required
                      />
                    </label>
                  )}
                  <label>
                    Estoque mínimo
                    <input
                      type="number"
                      min={0}
                      max={99999}
                      name="minimum"
                      defaultValue={current.minimum}
                      required
                    />
                  </label>
                </div>
              </>
            )}
            <StatusField active={current.active} />
            <ErrorBox message={message} />
            <button className="demo-btn primary">Salvar</button>
          </form>
        </Modal>
      )}
    </section>
  );
}
