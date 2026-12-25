const timezone = "America/Sao_Paulo";

export function dayAt(now: number, delta = 0) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: timezone }).format(
    now + delta * 86400000,
  );
}

export function dateLabel(day: string) {
  return day.split("-").reverse().join("/");
}

export function moment(now: number) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: timezone,
    dateStyle: "short",
    timeStyle: "short",
  }).format(now);
}

export function validDay(day: string) {
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(day)) return false;
  const value = Date.parse(day + "T12:00:00-03:00");
  return Number.isFinite(value) && dayAt(value) === day;
}
