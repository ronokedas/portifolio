import { type Store, hash, transaction, reserve } from "@/server/db";
import { readJson, safe, json, HttpError, clientIp } from "@/server/http";
import { issue, validity } from "./signature";

export async function issueRequest(
  request: Request,
  getStore: () => Store,
  now = Date.now(),
) {
  return safe(async () => {
    // A solicitação é sempre vazia. Dados da vistoria ficam na aba da demo.
    if (Object.keys(await readJson(request, 128)).length !== 0)
      throw new HttpError(400, "Este serviço não recebe dados do documento.");
    const { db, secret } = getStore();

    const source = hash(secret, "certificado", clientIp(request));
    transaction(db, () => {
      if (
        !reserve(db, "certificado:" + source, 12, validity, now) ||
        !reserve(db, "certificado", 240, validity, now)
      )
        throw new HttpError(
          429,
          "Limite de emissões de exemplo atingido. Tente mais tarde.",
        );
    });
    return json({ codigo: issue(secret, now) });
  });
}
