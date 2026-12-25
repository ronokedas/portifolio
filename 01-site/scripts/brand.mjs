import fs from "node:fs";
import sharp from "sharp";
import qr from "qrcode";
const dir = "../02-identidade-visual/",
  site = "https://www.4dtech.com.br/portifolio";
for (const path of ["logo", "qr-codes", "cores-e-fontes", "manual-de-marca"])
  fs.mkdirSync(dir + path, { recursive: true });
fs.mkdirSync("public", { recursive: true });
const symbol = (a, b) =>
  `<g transform="translate(11 0) skewX(-11)"><path fill="${a}" d="M23 1H37L16 30H29V20L42 2V30H48V41H42V51H29V41H0V32Z"/><path fill="${b}" fill-rule="evenodd" d="M49 1H71C89 1 98 10 98 26C98 41 88 51 71 51H49V45H54V26H49V16H62V39H71C80 39 85 34 85 26C85 18 81 13 71 13H49Z"/></g>`;
const word = (c) =>
  `<g fill="${c}" transform="translate(124 2)"><path d="M0 0H26V6H16V28H10V6H0ZM30 0H53V6H36V11H51V17H36V22H53V28H30ZM84 10H77Q76 5 71 5Q63 5 63 14Q63 23 71 23Q76 23 77 18H84Q82 29 71 29Q56 29 56 14Q56 -1 71 -1Q82 -1 84 10ZM89 0H95V11H108V0H114V28H108V17H95V28H89Z"/><text y="49" font-family="Arial, sans-serif" font-weight="bold" font-size="13" textLength="114" lengthAdjust="spacing" letter-spacing="5">SISTEMAS</text></g>`;
function logo(mode, icon = false, vertical = false) {
  const mono = mode.includes("mono"),
    light = mode.includes("claro"),
    c = light ? "white" : "#08152b",
    w = icon ? 110 : vertical ? 180 : 240,
    h = vertical ? 138 : 54;
  const m = symbol(
    mono ? c : light ? "#53ddff" : "#2656f6",
    mono ? c : light ? "#fff" : "#08152b",
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="4D Tech - Sistemas">${vertical ? '<g transform="translate(25 0) scale(1.2)">' + m + '</g><g transform="translate(-91 76)">' + word(c) + "</g>" : m + (icon ? "" : word(c))}</svg>`;
}
for (const m of ["claro", "escuro", "mono-claro", "mono-escuro"])
  for (const v of ["horizontal", "principal", "simbolo"]) {
    const svg = logo(m, v === "simbolo", v === "principal");
    const name =
      dir +
      "logo/" +
      (v === "simbolo" && m === "escuro" ? "simbolo" : v + "-" + m);
    fs.writeFileSync(name + ".svg", svg);
    await sharp(Buffer.from(svg), { density: 900 })
      .resize({ width: 2000 })
      .png()
      .toFile(name + ".png");
    if (v === "horizontal" && !m.includes("mono"))
      fs.writeFileSync(
        "public/marca" + (m === "claro" ? "" : "-escura") + ".svg",
        svg,
      );
  }
const fav = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" fill="#08152b" rx="25"/><g transform="translate(7 37) scale(1.05)">${symbol("#53ddff", "white")}</g></svg>`;
fs.writeFileSync("public/favicon.svg", fav);
fs.writeFileSync(dir + "logo/favicon.svg", fav);
for (const n of [16, 32, 48, 180, 192, 512]) {
  const buffer = await sharp(Buffer.from(fav), { density: 600 })
    .resize(n)
    .png()
    .toBuffer();
  fs.writeFileSync(dir + "logo/icon-" + n + ".png", buffer);
  if (n >= 180) fs.writeFileSync("public/icon-" + n + ".png", buffer);
  if (n === 48) {
    const head = Buffer.alloc(22);
    head[2] = 1;
    head[4] = 1;
    head[6] = 48;
    head[7] = 48;
    head[10] = 1;
    head[12] = 32;
    head.writeUInt32LE(buffer.length, 14);
    head[18] = 22;
    fs.writeFileSync(dir + "logo/favicon.ico", Buffer.concat([head, buffer]));
  }
}
const entries = {
  contato:
    "https://wa.me/5591989340275?text=" +
    encodeURIComponent(
      "Olá, vim pelo portfólio da 4D Tech e quero saber mais sobre um sistema para minha empresa.",
    ),
  portifolio: site,
};
for (const slug of ["gestao", "vistoria", "cobranca", "campo", "loja"])
  entries[slug] = site + "/demos/" + slug;
for (const slug of ["validar", "chamado", "pix"])
  entries[slug] = site + "/" + slug + "/DEMO-01";
for (const [key, text] of Object.entries(entries)) {
  const opt = { margin: 4, errorCorrectionLevel: "Q" },
    name = dir + "qr-codes/" + key;
  fs.writeFileSync(
    name + ".svg",
    await qr.toString(text, { ...opt, type: "svg" }),
  );
  fs.writeFileSync(
    name + ".png",
    await qr.toBuffer(text, { ...opt, width: 1600 }),
  );
  if (key === "contato") fs.copyFileSync(name + ".svg", "public/contato.svg");
}
fs.writeFileSync(
  dir + "qr-codes/destinos.json",
  JSON.stringify(entries, null, 2),
);
for (const face of ["manrope", "space-grotesk"]) {
  const from = "node_modules/@fontsource-variable/" + face + "/",
    to = dir + "cores-e-fontes/" + face;
  fs.copyFileSync(from + "LICENSE", to + "-OFL.txt");
  fs.copyFileSync(
    from + "files/" + face + "-latin-wght-normal.woff2",
    to + ".woff2",
  );
}
