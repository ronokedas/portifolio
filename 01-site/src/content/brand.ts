export const base = "/portifolio",
  url = "https://www.4dtech.com.br" + base,
  maps =
    "https://www.google.com/maps/place/4D+Tech+-+Sistemas/@-1.3621461,-48.4126377,17z/data=!3m1!4b1!4m6!3m5!1s0x92a46167bfc8e493:0x20efae512ebafad3!8m2!3d-1.3621461!4d-48.4126377!16s%2Fg%2F11jffdx8sd?hl=pt-BR",
  git = "https://github.com/ronokedas",
  address = "R. Pres. Costa e Silva - Cidade Nova, Ananindeua - PA, 67130-545";
export function whatsapp(
  assunto = "Quero saber mais sobre um sistema para minha empresa.",
) {
  return (
    "https://wa.me/5591989340275?text=" +
    encodeURIComponent("Olá, vim pelo portfólio da 4D Tech. " + assunto)
  );
}
export function track(
  evento: "visita" | "demo" | "tarefa" | "conversa",
  origem: string,
  demo?: string,
) {
  if (typeof window === "undefined" || navigator.doNotTrack === "1") return;
  void fetch(base + "/api/metricas", {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ evento, origem, demo }),
  }).catch(() => {});
}
