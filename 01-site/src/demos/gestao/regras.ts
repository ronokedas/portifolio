import {
  contains,
  dateBR,
  dayKey,
  integer,
  moveStock,
  nameOf,
  permit,
  valid,
  type Item,
} from "./comercio";

export type Product = Item & { minimum: number; cost: number };
export type Partner = {
  id: number;
  name: string;
  supplier: boolean;
  active: boolean;
};
export type Entry = {
  id: number;
  kind: "Venda" | "Compra";
  partner: number;
  product: number;
  description: string;
  units: number;
  total: number;
  issued: number;
  due: string;
  paid?: number;
  canceled?: number;
  operator: string;
};
type Event = { time: number; role: string; title: string };
export type ERP = {
  products: Product[];
  partners: Partner[];
  ledger: Entry[];
  history: Event[];
  next: number;
};
export type Action =
  | {
      kind: Entry["kind"];
      product: number;
      partner: number;
      units: number;
      days: number;
    }
  | { kind: "Baixa" | "Estorno" | "Cancelamento"; id: number }
  | { kind: "Produto"; data: Product }
  | { kind: "Contato"; data: Partner }
  | { kind: "Excluir produto" | "Excluir contato"; id: number }
  | { kind: "Ajuste"; id: number; change: number; reason: string };

export function initialERP(now = Date.now()): ERP {
  const products: Product[] = [
    {
      id: 1,
      name: "Café Especial • 500 g",
      stock: 6,
      price: 5000,
      cost: 2800,
      minimum: 4,
      active: true,
    },
    {
      id: 2,
      name: "Caneca de cerâmica",
      stock: 24,
      price: 3900,
      cost: 1800,
      minimum: 8,
      active: true,
    },
    {
      id: 3,
      name: "Filtro de papel • 30 un.",
      stock: 35,
      price: 1500,
      cost: 850,
      minimum: 5,
      active: true,
    },
    {
      id: 4,
      name: "Prensa francesa",
      stock: 9,
      price: 14990,
      cost: 8500,
      minimum: 3,
      active: true,
    },
    {
      id: 5,
      name: "Moedor manual",
      stock: 7,
      price: 11900,
      cost: 6900,
      minimum: 3,
      active: true,
    },
    {
      id: 6,
      name: "Café em grãos • 250 g",
      stock: 15,
      price: 3500,
      cost: 2250,
      minimum: 6,
      active: true,
    },
  ];
  const partners = [
    "Bistrô das Águas",
    "Casa do Sol",
    "Mirante do Rio",
    "Pousada da Mata",
    "Padaria dos Ipês",
    "Estação 23",
    "Café da Ilha",
    "Armazém do Norte",
    "Cerâmicas do Vale",
    "Grão da Serra",
  ].map((name, i) => ({
    id: 10 + i,
    name,
    supplier: i >= 7,
    active: true,
  }));
  const ledger: Entry[] = [3, 4, 9, 2, 8, 5, 12, 10, 4, 6, 3, 7].map(
    (units, i) => {
      const buy = i === 3 || i === 7 || i === 10;
      const item = products[(i + 1) % products.length];
      const days = Math.floor(i * 0.6);
      const issued = now - days * 86400000 - (i % 2) * 60000;
      return {
        id: 218 - i,
        kind: buy ? "Compra" : "Venda",
        partner: buy ? 17 + (i % 3) : 10 + (i % 7),
        product: item.id,
        description: item.name,
        units,
        total: units * (buy ? item.cost : item.price),
        issued,
        due: dayKey(issued, i % 2 ? 7 : 1),
        paid: [0, 3, 6, 10].includes(i) ? undefined : issued,
        operator: buy ? "Estoque" : "Vendedor",
      };
    },
  );
  return { products, partners, ledger, history: [], next: 219 };
}

export function accountStatus(entry: Entry, today: string) {
  if (entry.canceled) return "Cancelada";
  if (entry.paid) return "Quitada";
  return entry.due < today ? "Vencida" : "Em aberto";
}

export function totals(entries: Entry[]) {
  const result = {
    sales: 0,
    purchases: 0,
    income: 0,
    expense: 0,
    receivable: 0,
    payable: 0,
    cash: 0,
  };
  for (const entry of entries) {
    if (entry.canceled) continue;
    const sale = entry.kind === "Venda";
    result[sale ? "sales" : "purchases"] += entry.total;
    result[
      sale
        ? entry.paid
          ? "income"
          : "receivable"
        : entry.paid
          ? "expense"
          : "payable"
    ] += entry.total;
  }
  result.cash = result.income - result.expense;
  return result;
}

export function transact(
  state: ERP,
  role: string,
  action: Action,
  time = Date.now(),
): ERP {
  const { next, ledger, products, partners } = state;
  function event(title: string, changes: Partial<ERP>): ERP {
    return {
      ...state,
      ...changes,
      history: [{ time, title, role }, ...state.history],
    };
  }
  switch (action.kind) {
    case "Venda":
    case "Compra": {
      const sale = action.kind === "Venda";
      permit(role, sale ? "Vendedor" : "Estoque");
      integer(action.units, 1);
      integer(action.days, 1, 365);
      const product = products.find((p) => p.id === action.product);
      const partner = partners.find((p) => p.id === action.partner);
      valid(product?.active, "Escolha um produto ativo.");
      valid(
        partner?.active && partner.supplier !== sale,
        "Escolha um cadastro ativo do tipo correto.",
      );
      const entry = {
        id: next,
        product: product.id,
        partner: partner.id,
        description: product.name,
        kind: action.kind,
        issued: time,
        due: dayKey(time, action.days),
        units: action.units,
        operator: role,
        total: (sale ? product.price : product.cost) * action.units,
      };
      return event(
        action.kind +
          " #" +
          next +
          " · " +
          action.units +
          " un. de " +
          product.name,
        {
          products: moveStock(
            products,
            product.id,
            sale ? -action.units : action.units,
          ),
          ledger: [entry, ...ledger],
          next: next + 1,
        },
      );
    }
    case "Baixa":
    case "Estorno":
    case "Cancelamento": {
      permit(role, "Financeiro");
      const entry = ledger.find((e) => e.id === action.id);
      valid(
        entry && !entry.canceled,
        "A conta não existe ou já foi cancelada.",
      );
      const cancel = action.kind === "Cancelamento";
      if (action.kind === "Estorno")
        valid(entry.paid, "Só é possível estornar uma baixa efetivada.");
      else
        valid(
          !entry.paid,
          "Esta conta já foi quitada. Estorne a baixa antes de cancelar.",
        );
      return event(action.kind + " · " + entry.kind + " #" + entry.id, {
        ledger: ledger.map((e) =>
          e.id === entry.id
            ? {
                ...e,
                paid: action.kind === "Baixa" ? time : undefined,
                canceled: cancel ? time : undefined,
              }
            : e,
        ),
        products: cancel
          ? moveStock(
              products,
              entry.product,
              entry.kind === "Venda" ? entry.units : -entry.units,
            )
          : products,
      });
    }
    case "Ajuste": {
      permit(role, "Estoque");
      integer(Math.abs(action.change), 1);
      const product = products.find((p) => p.id === action.id);
      valid(product?.active, "Escolha um produto ativo.");
      return event(
        (action.change > 0 ? "Entrada " : "Saída ") +
          Math.abs(action.change) +
          " un. · " +
          product.name +
          " · " +
          nameOf(action.reason),
        {
          products: moveStock(products, action.id, action.change),
        },
      );
    }
    case "Produto": {
      permit(role, "Estoque");
      const p = action.data;
      const previous = products.find((item) => item.id === p.id);
      valid(!p.id || previous, "Produto não encontrado.");
      const product = {
        ...p,
        id: p.id || next,
        name: nameOf(p.name),
        stock: previous?.stock ?? integer(p.stock),
        price: integer(p.price, 1, 99999999),
        cost: integer(p.cost, 1, 99999999),
        minimum: integer(p.minimum),
      };
      return event(
        "Cadastro · " + product.name,
        previous
          ? {
              products: products.map((item) =>
                item.id === p.id ? product : item,
              ),
            }
          : { products: [product, ...products], next: next + 1 },
      );
    }
    case "Contato": {
      const p = action.data;
      permit(role, p.supplier ? "Estoque" : "Vendedor");
      const previous = partners.find((item) => item.id === p.id);
      valid(
        !p.id || previous?.supplier === p.supplier,
        "Cadastro incompatível.",
      );
      const contact = { ...p, id: p.id || next, name: nameOf(p.name) };
      return event(
        "Cadastro · " + contact.name,
        previous
          ? {
              partners: partners.map((item) =>
                item.id === p.id ? contact : item,
              ),
            }
          : { partners: [contact, ...partners], next: next + 1 },
      );
    }
    case "Excluir contato":
    case "Excluir produto": {
      const product = action.kind === "Excluir produto";
      const previous = (product ? products : partners).find(
        (p) => p.id === action.id,
      );
      valid(previous, "Cadastro não encontrado.");
      permit(
        role,
        "supplier" in previous && !previous.supplier ? "Vendedor" : "Estoque",
      );
      valid(
        !ledger.some((e) => (product ? e.product : e.partner) === action.id),
        "Há movimentos vinculados. Edite e marque como inativo.",
      );
      valid(
        !("stock" in previous) || previous.stock === 0,
        "Registre a saída das unidades antes de excluir.",
      );
      return event(
        "Exclusão · " + previous.name,
        product
          ? { products: products.filter((item) => item.id !== action.id) }
          : { partners: partners.filter((item) => item.id !== action.id) },
      );
    }
  }
}

export function filtered(
  state: ERP,
  query: string,
  type: string,
  status: string,
  today: string,
) {
  return state.ledger.filter((e) => {
    const partner = state.partners.find((p) => p.id === e.partner);
    return (
      (!type || e.kind === type) &&
      (!status || accountStatus(e, today) === status) &&
      contains(
        [e.id, e.description, partner?.name, dateBR(e.due)].join(" "),
        query,
      )
    );
  });
}

const decimalBR = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");

export function report(state: ERP, entries: Entry[], today: string) {
  const sums = totals(entries);
  return [
    [
      "Nº",
      "Tipo",
      "Cadastro",
      "Produto",
      "Un.",
      "Vencimento",
      "Situação",
      "R$",
    ],
    ...entries.map((e) => [
      String(e.id),
      e.kind,
      state.partners.find((p) => p.id === e.partner)?.name ?? "",
      e.description,
      String(e.units),
      dateBR(e.due),
      accountStatus(e, today),
      decimalBR(e.total),
    ]),
    ...[
      ["Vendas", sums.sales],
      ["Compras", sums.purchases],
      ["A receber", sums.receivable],
      ["A pagar", sums.payable],
      ["Entradas", sums.income],
      ["Saídas", sums.expense],
      ["Caixa", sums.cash],
    ].map(([key, value]) => [
      String(key),
      "",
      "",
      "",
      "",
      "",
      "",
      decimalBR(Number(value)),
    ]),
  ];
}
