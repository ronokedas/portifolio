import { database } from "@/server/db";
import { HttpError, json, readJson, safe } from "@/server/http";
import { authorize, enabled, login, logout } from "@/server/auth";
import { list, exportContacts, change } from "@/server/panel";

function cookie(value: string) {
  const response = json({ ok: true });
  response.headers.set("Set-Cookie", value);
  return response;
}

export function POST(request: Request) {
  return safe(async () => {
    if (!enabled(request.headers))
      throw new HttpError(404, "Página não encontrada.");
    const data = await readJson(request, 2048, true);
    const store = database();
    if (data.acao === "entrar") {
      const token = login(store, data.senha);
      if (!token) throw new HttpError(401, "Senha inválida.");
      return cookie(token);
    }
    const auth = authorize(store, request.headers);
    if (data.acao === "sair") return cookie(logout(store, auth.key));
    if (data.acao === "listar") return json(list(store, data.filtro));
    if (data.acao === "exportar") return exportContacts(store, data.filtro);
    change(store, data);
    return json({ ok: true });
  });
}
