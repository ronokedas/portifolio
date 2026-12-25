import { database } from "@/server/db";
import { clientIp, json, readJson, safe } from "@/server/http";
import { parseLead } from "@/server/validation";
import { submit } from "@/server/leads";
import { whatsapp } from "@/server/whatsappService";

export function POST(request: Request) {
  return safe(async () => {
    const lead = parseLead(await readJson(request), "orcamento");
    return json(await submit(database(), lead, clientIp(request), whatsapp));
  });
}
