export const LIMIT = 60 * 60 * 1000;
export const WARNING = LIMIT - 5 * 60 * 1000;
export function idleState(last: number, now: number) {
  const elapsed = now - last;
  if (!Number.isFinite(last) || elapsed >= LIMIT || elapsed < 0)
    return "expired";
  return elapsed >= WARNING ? "warning" : "active";
}

export function session(slug: string) {
  const key = "4d-demo:" + slug + ":";
  const version = 1;
  const remove = () => {
    try {
      sessionStorage.removeItem(key + "access");
      sessionStorage.removeItem(key + "state");
    } catch {
      /* O navegador pode permitir só memória. */
    }
  };
  function load<T>(part: "access" | "state"): T | null {
    try {
      const raw = sessionStorage.getItem(key + part);
      if (raw) {
        const record = JSON.parse(raw);
        if (record.version === version) return record.data;
        remove();
      }
    } catch {
      remove();
    }
    return null;
  }
  function save(part: "access" | "state", data: unknown) {
    try {
      sessionStorage.setItem(key + part, JSON.stringify({ version, data }));
      return true;
    } catch {
      remove();
      return false;
    }
  }
  return { remove, load, save };
}
