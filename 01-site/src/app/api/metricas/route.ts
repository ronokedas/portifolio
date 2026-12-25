import { database } from "@/server/db";
import { clientIp, json, readJson, safe } from "@/server/http";
import { publicEvent } from "@/server/leads";

export function POST(request: Request) {
  return safe(async () => {
    const data = await readJson(request, 512);
    if (request.headers.get("dnt") !== "1")
      publicEvent(database(), data, clientIp(request));
    return json({ ok: true });
  });
}
