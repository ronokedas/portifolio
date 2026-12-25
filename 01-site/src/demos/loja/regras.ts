import {
  integer,
  moveStock,
  nameOf,
  permit,
  valid,
  type Item,
} from "../gestao/comercio";

export const PIX_URL = "https://www.4dtech.com.br/portifolio/pix/DEMO-01";
export const categories = ["Cafés", "Utensílios", "Kits"] as const;
export type Product = Item & {
  category: (typeof categories)[number];
  art: string;
  detail: string;
};
export type Quantity = { id: number; units: number };
export type OrderLine = Quantity & { name: string; price: number };
export const stages = [
  "Pago",
  "Em separação",
  "Em transporte",
  "Entregue",
] as const;
export type Stage = (typeof stages)[number] | "Cancelado";
type OrderEvent = { status: Stage; time: number; role: string };
export type Order = {
  id: number;
  mine: boolean;
  buyer: string;
  delivery: string;
  lines: OrderLine[];
  status: Stage;
  events: OrderEvent[];
};
export type Shop = {
  products: Product[];
  cart: Quantity[];
  orders: Order[];
  notifications: number[];
  next: number;
  checkout: number;
  history: { time: number; role: string; text: string }[];
};
export type Action =
  | { kind: "Carrinho"; id: number; units: number }
  | { kind: "Restaurar" }
  | { kind: "Pix"; ticket: number; delivery: string }
  | { kind: "Cancelar" | "Avançar"; id: number; status: Stage }
  | { kind: "Produto"; product: Product }
  | { kind: "Excluir"; id: number };

export const exampleCart = [
  { id: 1, units: 1 },
  { id: 4, units: 1 },
];

export function initialShop(now = Date.now()): Shop {
  const products: Product[] = [
    {
      id: 1,
      name: "Serra do Sol",
      detail: "250 g · Caramelo e cacau",
      category: "Cafés",
      art: "sol",
      price: 3890,
      stock: 8,
      active: true,
    },
    {
      id: 2,
      name: "Flor da Mata",
      detail: "250 g · Jasmim e mel",
      category: "Cafés",
      art: "mata",
      price: 4450,
      stock: 5,
      active: true,
    },
    {
      id: 3,
      name: "Rio de Dentro",
      detail: "500 g · Chocolate intenso",
      category: "Cafés",
      art: "rio",
      price: 6200,
      stock: 0,
      active: true,
    },
    {
      id: 4,
      name: "Caneca Duna",
      detail: "Cerâmica · 280 ml",
      category: "Utensílios",
      art: "duna",
      price: 3500,
      stock: 9,
      active: true,
    },
    {
      id: 5,
      name: "Caneca Lago",
      detail: "Cerâmica · 280 ml",
      category: "Utensílios",
      art: "lago",
      price: 3500,
      stock: 2,
      active: true,
    },
    {
      id: 6,
      name: "Dupla da manhã",
      detail: "Serra do Sol e Flor da Mata",
      category: "Kits",
      art: "duo",
      price: 7750,
      stock: 4,
      active: true,
    },
    {
      id: 7,
      name: "Lua Nova",
      detail: "250 g · Amêndoa e baunilha",
      category: "Cafés",
      art: "lua",
      price: 4190,
      stock: 7,
      active: true,
    },
    {
      id: 8,
      name: "Café a dois",
      detail: "Duas canecas em cerâmica",
      category: "Kits",
      art: "par",
      price: 6400,
      stock: 4,
      active: true,
    },
  ];
  const orders = [
    "Ana Lima",
    "Pedro dos Reis",
    "Joana Martins",
    "Bruno Campos",
    "Bela Sousa",
    "Anita Vieira",
    "Caio Antunes",
  ].map((buyer, i): Order => {
    const { name, price, id } = products[i];
    const status = stages[Math.min(i + 1, 3)];
    return {
      id: 320 + i,
      mine: false,
      buyer,
      delivery: "Entrega local",
      lines: [{ id, name, price, units: 1 }],
      status,
      events: stages.slice(0, Math.min(i + 2, 4)).map((step, j) => ({
        status: step,
        role: ["Comprador", "Lojista", "Expedição", "Expedição"][j],
        time: now - (i + 1) * 86400000 + j * 3600000,
      })),
    };
  });
  return {
    products,
    orders,
    cart: exampleCart,
    notifications: [],
    next: 327,
    checkout: 1,
    history: [],
  };
}

export function cartLines(shop: Shop) {
  return shop.cart.map((line) => {
    const p = shop.products.find((product) => product.id === line.id);
    valid(p, "Produto ausente.");
    return { ...line, ...p };
  });
}

export function amount(lines: (Quantity & { price: number })[]) {
  return lines.reduce((sum, line) => sum + line.units * line.price, 0);
}

export function canCancel(order: Order) {
  return order.status === "Pago" || order.status === "Em separação";
}

export function changeShop(
  shop: Shop,
  role: string,
  action: Action,
  time = Date.now(),
): Shop {
  const { products, cart, orders, next, checkout } = shop;
  function log(text: string, changes: Partial<Shop>) {
    return {
      ...shop,
      ...changes,
      history: [{ text, role, time }, ...shop.history],
    };
  }
  function available(line: Quantity) {
    const product = products.find((p) => p.id === line.id);
    valid(
      product?.active,
      "Produto indisponível. Remova o item para continuar.",
    );
    valid(
      line.units <= product.stock,
      "Estoque insuficiente para " +
        product.name +
        ". Disponível " +
        product.stock +
        " un.",
    );
    integer(line.units, 1);
    return product;
  }
  switch (action.kind) {
    case "Carrinho": {
      permit(role, "Comprador");
      const { id, units } = action;
      if (units === 0)
        return {
          ...shop,
          cart: cart.filter((line) => line.id !== id),
          checkout: checkout + 1,
        };
      available(action);
      const exists = cart.some((line) => line.id === id);
      const items = exists
        ? cart.map((line) => (line.id === id ? { id, units } : line))
        : [...cart, { id, units }];
      return { ...shop, cart: items, checkout: checkout + 1 };
    }
    case "Restaurar": {
      permit(role, "Comprador");
      const availableLines = exampleCart.filter((line) =>
        products.some(
          (p) => line.id === p.id && p.active && p.stock >= line.units,
        ),
      );
      valid(availableLines.length, "Os itens da sugestão estão indisponíveis.");
      return { ...shop, cart: availableLines, checkout: checkout + 1 };
    }
    case "Pix": {
      permit(role, "Comprador");
      valid(
        action.ticket === checkout,
        "O carrinho mudou ou este Pix já foi confirmado. Confira seus pedidos.",
      );
      valid(cart.length, "Adicione um item ao carrinho.");
      valid(
        ["Entrega local", "Retirada na loja"].includes(action.delivery),
        "Escolha a entrega de exemplo.",
      );
      const lines = cart.map((line) => {
        const { name, price } = available(line);
        return { ...line, price, name };
      });
      const order: Order = {
        id: next,
        lines,
        delivery: action.delivery,
        mine: true,
        buyer: "Lia Ramos",
        status: "Pago",
        events: [{ status: "Pago", role, time }],
      };
      return log(
        "Pix simulado · pedido #" +
          next +
          " · baixa de estoque e aviso ao lojista",
        {
          orders: [order, ...orders],
          cart: [],
          products: cart.reduce(
            (items, line) => moveStock(items, line.id, -line.units),
            products,
          ),
          notifications: [next, ...shop.notifications],
          next: next + 1,
          checkout: checkout + 1,
        },
      );
    }
    case "Cancelar":
    case "Avançar": {
      const order = orders.find((item) => item.id === action.id);
      valid(
        order && order.status === action.status,
        "O pedido já foi atualizado.",
      );
      const cancel = action.kind === "Cancelar";
      if (cancel) {
        if (order.mine) permit(role, "Lojista", "Comprador");
        else permit(role, "Lojista");
        valid(canCancel(order), "Só é possível cancelar antes do envio.");
      } else {
        permit(role, order.status === "Pago" ? "Lojista" : "Expedição");
        valid(
          order.status !== "Cancelado" && order.status !== "Entregue",
          "Pedido encerrado.",
        );
      }
      const status: Stage = cancel
        ? "Cancelado"
        : stages[stages.findIndex((step) => step === order.status) + 1];
      return log(
        "Pedido #" +
          order.id +
          " · " +
          status +
          (cancel ? " · estoque reposto" : ""),
        {
          orders: orders.map((item) =>
            item.id === order.id
              ? {
                  ...item,
                  status,
                  events: [...item.events, { status, time, role }],
                }
              : item,
          ),
          products: cancel
            ? order.lines.reduce(
                (items, line) => moveStock(items, line.id, line.units),
                products,
              )
            : products,
        },
      );
    }
    case "Produto": {
      permit(role, "Lojista");
      const product = action.product;
      const previous = products.find((p) => p.id === product.id);
      valid(!product.id || previous, "Produto não encontrado.");
      valid(categories.includes(product.category), "Categoria inválida.");
      const item = {
        ...product,
        id: product.id || next,
        name: nameOf(product.name),
        detail: nameOf(product.detail),
        stock: integer(product.stock),
        price: integer(product.price, 1, 99999999),
      };
      return log("Cadastro · " + item.name + " · " + item.stock + " un.", {
        products: previous
          ? products.map((p) => (p.id === product.id ? item : p))
          : [item, ...products],
        next: previous ? next : next + 1,
        checkout: checkout + 1,
      });
    }
    case "Excluir": {
      permit(role, "Lojista");
      const product = products.find((p) => p.id === action.id);
      valid(product, "Produto não encontrado.");
      valid(
        !orders.some((o) => o.lines.some((line) => line.id === action.id)) &&
          !cart.some((line) => line.id === action.id),
        "Este item está ligado a um pedido ou carrinho. Você pode desativá-lo no cadastro.",
      );
      valid(
        !exampleCart.some((line) => line.id === action.id),
        "Este item faz parte do exemplo. Desative-o no cadastro.",
      );
      return log("Exclusão · " + product.name, {
        products: products.filter((p) => p.id !== action.id),
      });
    }
  }
}
