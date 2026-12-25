import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Modal, money, useDemo } from "@/demos/shared";
import { cents, contains } from "../gestao/comercio";
import {
  Confirm,
  ErrorBox,
  NameField,
  Pager,
  PriceField,
  SearchBox,
  Select,
  StatusField,
} from "../gestao/controles";
import ui from "../gestao/painel.module.css";
import { categories, type Action, type Product } from "./regras";
import type { Screen } from "./index";

const blank: Product = {
  id: 0,
  name: "",
  category: "Cafés",
  detail: "",
  art: "lua",
  active: true,
  price: 0,
  stock: 0,
};

export function Inventory({ data, run }: Screen) {
  const [query, search] = useState("");
  const [order, sort] = useState("Cadastro");
  const [status, filter] = useState("");
  const [edit, editing] = useState<Product>();
  const [remove, removing] = useState<Product>();
  const [message, setMessage] = useState("");
  const { toast } = useDemo();
  const rows = data.products
    .filter(
      (p) =>
        contains(p.name + " " + p.detail + " " + p.category, query) &&
        (!status ||
          (status === "Esgotado"
            ? !p.stock && p.active
            : p.active === (status === "Ativo"))),
    )
    .sort((a, b) =>
      order === "Nome"
        ? a.name.localeCompare(b.name, "pt-BR")
        : order === "Menor estoque"
          ? a.stock - b.stock
          : 0,
    );
  function close() {
    editing(undefined);
    removing(undefined);
    setMessage("");
  }
  function save(build: () => Action) {
    try {
      run(build());
      close();
      toast(
        remove
          ? "Produto excluído."
          : "Produto salvo. O catálogo já está atualizado.",
      );
    } catch (cause) {
      setMessage((cause as Error).message);
    }
  }
  return (
    <section className="demo-card demo-stack">
      <div className={ui.footer}>
        <h2>Estoque · {rows.length} produtos</h2>
        <button className="demo-btn primary" onClick={() => editing(blank)}>
          <Plus size={16} />
          Novo produto
        </button>
      </div>
      <div className={ui.filters}>
        <SearchBox
          query={query}
          onChange={search}
          placeholder="Buscar por produto ou categoria"
        />
        <Select
          label="Situação"
          value={status}
          setValue={filter}
          options={["Ativo", "Inativo", "Esgotado"]}
          all="Situação"
        />
        <Select
          label="Ordenar"
          value={order}
          setValue={sort}
          options={["Cadastro", "Nome", "Menor estoque"]}
        />
      </div>
      <Pager
        key={JSON.stringify([query, order, status, data.products.length])}
        items={rows}
      >
        {(entries) => (
          <div>
            {entries.map((item) => (
              <article key={item.id} className={ui.line}>
                <div className={ui.grow}>
                  <strong>{item.name}</strong>
                  <div className="demo-muted">
                    {item.category} · {item.detail}
                  </div>
                </div>
                <span>{money(item.price)}</span>
                <strong>{item.stock} un.</strong>
                <span
                  className={item.active && item.stock ? "demo-badge" : ui.late}
                >
                  {item.active
                    ? item.stock
                      ? "Ativo"
                      : "Esgotado"
                    : "Inativo"}
                </span>
                <div className="demo-row">
                  <button className="demo-btn" onClick={() => editing(item)}>
                    <Pencil size={15} />
                    Editar
                  </button>
                  <button
                    className="demo-btn danger"
                    onClick={() => removing(item)}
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
      {remove && (
        <Confirm
          title="Excluir produto?"
          button="Confirmar exclusão"
          onClose={close}
          message={message}
          onConfirm={() => save(() => ({ kind: "Excluir", id: remove.id }))}
        >
          <p>
            Remover <strong>{remove.name}</strong> do estoque e do catálogo?
          </p>
        </Confirm>
      )}
      {edit && (
        <Modal
          title={edit.id ? "Editar produto" : "Novo produto"}
          onClose={close}
        >
          <form
            className="demo-stack"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              save(() => ({
                kind: "Produto",
                product: {
                  ...edit,
                  name: String(form.get("name")),
                  detail: String(form.get("detail")),
                  category: form.get("category") as Product["category"],
                  price: cents(String(form.get("price"))),
                  active: form.get("active") === "1",
                  stock: Number(form.get("stock")),
                  art: String(form.get("art")),
                },
              }));
            }}
          >
            <NameField name={edit.name} />
            <label>
              Descrição
              <input
                name="detail"
                defaultValue={edit.detail}
                required
                minLength={2}
                maxLength={50}
                placeholder="Ex. 250 g · Torra média"
              />
            </label>
            <div className={ui.fields}>
              <PriceField value={edit.price} />
              <label>
                Estoque
                <input
                  name="stock"
                  type="number"
                  min={0}
                  max={99999}
                  required
                  defaultValue={edit.stock}
                />
              </label>
              <label>
                Categoria
                <select name="category" defaultValue={edit.category}>
                  {categories.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </label>
              <StatusField active={edit.active} />
            </div>
            <label>
              Ilustração
              <select name="art" defaultValue={edit.art}>
                {Object.entries({
                  sol: "Pacote âmbar",
                  mata: "Pacote verde",
                  rio: "Pacote azul",
                  lua: "Pacote violeta",
                  duna: "Caneca areia",
                  lago: "Caneca azul",
                  par: "Duas canecas",
                  duo: "Dois pacotes",
                }).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <ErrorBox message={message} />
            <button className="demo-btn primary">Salvar</button>
          </form>
        </Modal>
      )}
    </section>
  );
}
