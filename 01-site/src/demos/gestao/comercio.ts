export function valid(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function permit(role: string, ...roles: string[]) {
  valid(
    role === "Administrador" || roles.includes(role),
    "Ação restrita. Troque para o perfil " +
      (roles[0] || "Administrador") +
      ".",
  );
}

export type Item = {
  id: number;
  name: string;
  price: number;
  stock: number;
  active: boolean;
};

export function nameOf(value: string) {
  const name = value.trim().replace(/\s+/g, " ");
  valid(
    name.length >= 2 && name.length <= 50,
    "Use de 2 a 50 caracteres no nome.",
  );
  return name;
}

export function integer(value: number, min = 0, max = 99999) {
  valid(
    Number.isSafeInteger(value) && value >= min && value <= max,
    "Informe um número inteiro de " + min + " a " + max + ".",
  );
  return value;
}

export function cents(value: string) {
  valid(
    /^\d{1,6}([.,]\d{1,2})?$/.test(value),
    "Digite o preço em reais com até duas casas decimais.",
  );
  const [reais, fraction = ""] = value.split(/[.,]/);
  return integer(+reais * 100 + Number(fraction.padEnd(2, "0")), 1, 99999999);
}

export function moveStock<T extends Item>(
  products: T[],
  id: number,
  delta: number,
) {
  const product = products.find((p) => p.id === id);
  valid(product, "Produto não encontrado.");
  valid(
    product.stock + delta >= 0,
    "Estoque insuficiente. Há " +
      product.stock +
      " un. de " +
      product.name +
      ".",
  );
  const stock = integer(product.stock + delta);
  return products.map((p) => (p.id === id ? { ...p, stock } : p));
}

export function contains(value: string, query: string) {
  const fold = (input: string) =>
    input
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  return fold(value).includes(fold(query.trim()));
}

const timeZone = "America/Sao_Paulo";
export function dayKey(time: number, offset = 0) {
  return new Date(time + offset * 86400000).toLocaleDateString("sv-SE", {
    timeZone,
  });
}

export function dateBR(day: string) {
  return day.split("-").reverse().join("/");
}

export function stamp(time: number) {
  return new Date(time).toLocaleString("pt-BR", {
    timeZone,
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function csv(rows: string[][]) {
  return (
    "\ufeff" +
    rows
      .map((row) =>
        row
          .map((value) => {
            const safe = /^\s*[=+\-@＝＋－＠]/.test(value)
              ? "'" + value
              : value;
            return (
              '"' + safe.replace(/"/g, '""').replace(/[\n\r\t]/g, " ") + '"'
            );
          })
          .join(";"),
      )
      .join("\r\n")
  );
}
