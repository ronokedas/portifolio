import { test } from "node:test";
import { strict as assert } from "node:assert";
import {
  cents,
  contains,
  csv,
  dateBR,
  dayKey,
  integer,
  moveStock,
  stamp,
} from "../src/demos/gestao/comercio";
import {
  accountStatus,
  filtered,
  initialERP,
  report,
  totals,
  transact,
} from "../src/demos/gestao/regras";
import {
  amount,
  canCancel,
  cartLines,
  changeShop,
  exampleCart,
  initialShop,
  PIX_URL,
} from "../src/demos/loja/regras";

const now = Date.parse("2026-12-25T02:55:00Z");
const sale = {
  kind: "Venda",
  product: 1,
  partner: 10,
  units: 2,
  days: 30,
} as const;
const buy = { ...sale, kind: "Compra", partner: 17, units: 6 } as const;
const day = dayKey(now);
const pix = { kind: "Pix", ticket: 1, delivery: "Entrega local" } as const;

test("Comércio · centavos, limites e data em Brasília", () => {
  assert.equal(day, "2026-12-24");
  assert.equal(stamp(now), "24/12/2026, 23:55");
  assert.equal(dayKey(now + 300000), "2026-12-25");
  assert.equal(dateBR(dayKey(now, 8)), "01/01/2027");
  assert.equal(cents("0,09"), 9);
  assert.equal(cents("34.6"), 3460);
  assert.equal(cents("99"), 9900);
  for (const text of ["0", "-1", "123,001", "1e7", ".", "1000000", "1/2"])
    assert.throws(() => cents(text));
  for (const number of [NaN, 0.5, -1, 100000, Infinity])
    assert.throws(() => integer(number));
  assert(contains("Café do Pará", "  para "));
  assert.throws(() => moveStock([], 1, 2), /não encontrado/);
});

test("Gestão · venda a prazo, mínimo, caixa na baixa e bloqueio de repetição", () => {
  const start = initialERP(now);
  const original = totals(start.ledger);
  const sold = transact(start, "Vendedor", sale, now);
  const invoice = sold.ledger[0];
  assert.equal(invoice.total, 10000);
  assert.equal(invoice.due, "2027-01-23");
  assert.equal(sold.products[0].stock, 4);
  assert.equal(sold.products[0].minimum, 4);
  assert.equal(totals(sold.ledger).cash, original.cash);
  assert.equal(totals(sold.ledger).receivable, original.receivable + 10000);
  assert.equal(totals(sold.ledger).sales, original.sales + 10000);
  assert.equal(accountStatus(invoice, invoice.due), "Em aberto");
  assert.equal(accountStatus(invoice, "2027-01-24"), "Vencida");
  const settle = { kind: "Baixa", id: invoice.id } as const;
  assert.throws(() => transact(sold, "Vendedor", settle), /Financeiro/);
  assert.throws(() => transact(sold, "Estoque", settle), /Financeiro/);
  const paid = transact(sold, "Financeiro", settle);
  assert.equal(accountStatus(paid.ledger[0], day), "Quitada");
  assert.equal(totals(paid.ledger).cash, original.cash + 10000);
  assert.equal(totals(paid.ledger).receivable, original.receivable);
  assert.throws(() => transact(paid, "Financeiro", settle), /quitada/);
  assert.deepEqual(start, initialERP(now));
});

test("Gestão · estorno e cancelamento não deixam saldo ou baixa duplicada", () => {
  const start = initialERP(now);
  const sold = transact(start, "Vendedor", sale);
  const id = sold.ledger[0].id;
  const undo = { kind: "Estorno", id } as const;
  const cancel = { kind: "Cancelamento", id } as const;
  assert.throws(() => transact(sold, "Financeiro", undo));
  const paid = transact(sold, "Administrador", { kind: "Baixa", id });
  assert.throws(() => transact(paid, "Financeiro", cancel), /Estorne/);
  const undone = transact(paid, "Financeiro", undo);
  assert.deepEqual(totals(undone.ledger), totals(sold.ledger));
  const canceled = transact(undone, "Financeiro", cancel);
  assert.equal(accountStatus(canceled.ledger[0], day), "Cancelada");
  assert.deepEqual(totals(canceled.ledger), totals(start.ledger));
  assert.deepEqual(canceled.products, start.products);
  assert.throws(() => transact(canceled, "Administrador", cancel), /cancelada/);
  assert.throws(() =>
    transact(canceled, "Administrador", { kind: "Baixa", id }),
  );
  assert.equal(canceled.history.length, 4);
});

test("Gestão · compra cria obrigação, pagamento reduz o caixa, cancelamento exige estoque", () => {
  const start = initialERP(now);
  const sold = transact(start, "Vendedor", sale);
  const original = totals(sold.ledger);
  const bought = transact(sold, "Estoque", buy);
  const id = bought.ledger[0].id;
  assert.equal(bought.products[0].stock, 10);
  assert.equal(totals(bought.ledger).payable, original.payable + 16800);
  assert.equal(totals(bought.ledger).cash, original.cash);
  const paid = transact(bought, "Financeiro", { kind: "Baixa", id });
  assert.equal(totals(paid.ledger).cash, original.cash - 16800);
  const empty = transact(bought, "Estoque", {
    kind: "Ajuste",
    id: 1,
    change: -9,
    reason: "Perda",
  });
  assert.throws(
    () => transact(empty, "Financeiro", { kind: "Cancelamento", id }),
    /insuficiente/,
  );
  const canceled = transact(bought, "Financeiro", { kind: "Cancelamento", id });
  assert.deepEqual(canceled.products, sold.products);
  assert.deepEqual(totals(canceled.ledger), original);
});

test("Gestão · saldo insuficiente, cadastros incompatíveis e ações restritas são bloqueados", () => {
  const state = initialERP(now);
  assert.throws(
    () => transact(state, "Vendedor", { ...sale, units: 7 }),
    /insuficiente/,
  );
  assert.throws(() => transact(state, "Vendedor", { ...sale, partner: 17 }));
  assert.throws(() => transact(state, "Vendedor", { ...sale, product: 99 }));
  assert.throws(() => transact(state, "Vendedor", { ...sale, units: 0 }));
  assert.throws(() => transact(state, "Vendedor", buy));
  assert.throws(() => transact(state, "Financeiro", sale));
  assert.throws(() =>
    transact(state, "Estoque", { kind: "Excluir contato", id: 10 }),
  );
  assert.throws(
    () => transact(state, "Administrador", { kind: "Excluir produto", id: 1 }),
    /vinculados/,
  );
  assert.throws(() =>
    transact(state, "Estoque", {
      kind: "Contato",
      data: { ...state.partners[0], supplier: true },
    }),
  );
  assert.throws(() =>
    transact(state, "Estoque", {
      kind: "Ajuste",
      id: 2,
      change: 0,
      reason: "Ajustar",
    }),
  );
  assert.deepEqual(state, initialERP(now));
});

test("Gestão · cadastros, inativação e ajustes preservam vínculos e histórico", () => {
  const state = initialERP(now);
  const add = transact(state, "Vendedor", {
    kind: "Contato",
    data: {
      id: 0,
      name: "  Casa   das flores  ",
      active: true,
      supplier: false,
    },
  });
  const contact = add.partners[0];
  assert.equal(contact.name, "Casa das flores");
  const inactive = transact(add, "Vendedor", {
    kind: "Contato",
    data: { ...contact, active: false },
  });
  assert.throws(() =>
    transact(inactive, "Vendedor", { ...sale, partner: contact.id }),
  );
  const removed = transact(inactive, "Vendedor", {
    kind: "Excluir contato",
    id: contact.id,
  });
  assert.deepEqual(removed.partners, state.partners);
  const stocked = transact(removed, "Estoque", {
    kind: "Produto",
    data: { ...state.products[0], id: 0, stock: 1 },
  });
  const id = stocked.products[0].id;
  const changed = transact(stocked, "Estoque", {
    kind: "Produto",
    data: { ...stocked.products[0], stock: 99, price: 4900 },
  });
  assert.equal(changed.products[0].stock, 1);
  assert.equal(changed.products[0].price, 4900);
  assert.throws(() =>
    transact(changed, "Estoque", { kind: "Excluir produto", id }),
  );
  const adjusted = transact(changed, "Estoque", {
    kind: "Ajuste",
    id,
    change: -1,
    reason: "Perda",
  });
  assert.deepEqual(
    transact(adjusted, "Estoque", { kind: "Excluir produto", id }).products,
    state.products,
  );
});

test("Gestão · tabela de impressão e CSV compartilham filtro e totais em centavos", () => {
  const sold = transact(initialERP(now), "Vendedor", sale, now);
  const paid = transact(sold, "Financeiro", { kind: "Baixa", id: 219 }, now);
  const filteredRows = filtered(paid, "219", "Venda", "Quitada", day);
  const table = report(paid, filteredRows, day);
  assert.equal(table.length, 9);
  assert.equal(table[1].at(-1), "100,00");
  assert.equal(table.at(-1)?.at(-1), "100,00");
  assert.equal(table.at(-1)?.[0], "Caixa");
  assert(csv(table).endsWith('"100,00"'));
  assert.equal(filtered(paid, "219", "Compra", "", day).length, 0);
  assert.equal(filtered(paid, "", "", "Vencida", day).length, 2);
  assert.equal(csv([[" =2+2", 'a"b', "a\nb"]]), '\ufeff"\' =2+2";"a""b";"a b"');
});

test("Loja · edição, remoção, reposição do carrinho e validação de estoque", () => {
  const state = initialShop(now);
  assert.equal(amount(cartLines(state)), 7390);
  const plus = changeShop(state, "Comprador", {
    kind: "Carrinho",
    id: 1,
    units: 2,
  });
  const one = changeShop(plus, "Comprador", {
    kind: "Carrinho",
    id: 4,
    units: 0,
  });
  assert.equal(amount(cartLines(one)), 7780);
  const add = changeShop(one, "Comprador", {
    kind: "Carrinho",
    id: 2,
    units: 1,
  });
  assert.equal(add.cart.length, 2);
  const reset = changeShop(add, "Comprador", { kind: "Restaurar" });
  assert.deepEqual(reset.cart, exampleCart);
  assert.throws(
    () => changeShop(state, "Comprador", { kind: "Carrinho", id: 3, units: 1 }),
    /insuficiente/,
  );
  assert.throws(() =>
    changeShop(state, "Comprador", { kind: "Carrinho", id: 2, units: 1.5 }),
  );
  assert.throws(() => changeShop(reset, "Comprador", pix), /mudou/);
  assert.deepEqual(state, initialShop(now));
});

test("Loja · duplo clique cria um único pedido, uma baixa e um aviso, sem carga bancária", () => {
  const start = initialShop(now);
  assert.equal(PIX_URL, "https://www.4dtech.com.br/portifolio/pix/DEMO-01");
  const paid = changeShop(start, "Comprador", pix, now);
  assert.throws(() => changeShop(paid, "Comprador", pix, now), /confirmado/);
  assert.throws(
    () => changeShop(paid, "Comprador", { ...pix, ticket: paid.checkout }),
    /Adicione/,
  );
  assert.equal(paid.orders.length, start.orders.length + 1);
  assert.equal(amount(paid.orders[0].lines), 7390);
  assert.equal(paid.products[0].stock, 7);
  assert.equal(paid.products[3].stock, 8);
  assert.deepEqual(paid.notifications, [327]);
  assert.equal(paid.history.length, 1);
  assert.equal(paid.cart.length, 0);
});

test("Loja · cancelamento elegível repõe uma vez e preserva pedido e aviso", () => {
  const shop = initialShop(now);
  const paid = changeShop(shop, "Comprador", pix);
  const cancel = { kind: "Cancelar", id: 327, status: "Pago" } as const;
  assert.throws(() => changeShop(paid, "Expedição", cancel));
  assert.throws(
    () =>
      changeShop(paid, "Comprador", {
        ...cancel,
        id: 320,
        status: "Em separação",
      }),
    /Lojista/,
  );
  const canceled = changeShop(paid, "Comprador", cancel);
  assert.deepEqual(canceled.products, shop.products);
  assert.equal(canceled.orders[0].status, "Cancelado");
  assert.throws(() => changeShop(canceled, "Lojista", cancel));
  assert.throws(() =>
    changeShop(canceled, "Lojista", { ...cancel, status: "Cancelado" }),
  );
  assert.deepEqual(canceled.notifications, [327]);
});

test("Loja · permissões por etapa e acompanhamento até a entrega", () => {
  const shop = initialShop(now);
  assert.throws(() => changeShop(shop, "Lojista", pix), /Comprador/);
  const paid = changeShop(shop, "Comprador", pix);
  const pack = { kind: "Avançar", id: 327, status: "Pago" } as const;
  assert.throws(() => changeShop(paid, "Comprador", pack), /Lojista/);
  const packed = changeShop(paid, "Lojista", pack);
  assert(canCancel(packed.orders[0]));
  const ship = { ...pack, status: "Em separação" } as const;
  assert.throws(() => changeShop(packed, "Lojista", ship), /Expedição/);
  const shipped = changeShop(packed, "Expedição", ship);
  assert(!canCancel(shipped.orders[0]));
  assert.throws(() =>
    changeShop(shipped, "Comprador", {
      kind: "Cancelar",
      id: 327,
      status: "Em transporte",
    }),
  );
  const delivered = changeShop(shipped, "Expedição", {
    ...pack,
    status: "Em transporte",
  });
  assert.equal(delivered.orders[0].status, "Entregue");
  assert.equal(delivered.orders[0].events.length, 4);
  assert.throws(() =>
    changeShop(delivered, "Administrador", { ...pack, status: "Entregue" }),
  );
});

test("Loja · cadastro, edição e exclusão, bloqueio de dependências e de carrinho desatualizado", () => {
  const shop = initialShop(now);
  const product = { ...shop.products[0], id: 0, name: "Café teste" };
  assert.throws(() =>
    changeShop(shop, "Comprador", { kind: "Produto", product }),
  );
  const added = changeShop(shop, "Lojista", { kind: "Produto", product });
  const updated = changeShop(added, "Lojista", {
    kind: "Produto",
    product: { ...added.products[0], price: 9500 },
  });
  assert.equal(updated.products[0].price, 9500);
  const removed = changeShop(updated, "Lojista", { kind: "Excluir", id: 327 });
  assert.deepEqual(removed.products, shop.products);
  assert.throws(
    () => changeShop(shop, "Lojista", { kind: "Excluir", id: 1 }),
    /ligado/,
  );
  const out = changeShop(shop, "Lojista", {
    kind: "Produto",
    product: { ...shop.products[0], stock: 0 },
  });
  assert.throws(
    () => changeShop(out, "Comprador", { ...pix, ticket: out.checkout }),
    /insuficiente/,
  );
  assert.deepEqual(changeShop(out, "Comprador", { kind: "Restaurar" }).cart, [
    { id: 4, units: 1 },
  ]);
});
