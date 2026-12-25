import { database } from "@/server/db";
import { clientIp, json, readJson, safe } from "@/server/http";
import { optOut } from "@/server/leads";

export function POST(request: Request) {
  return safe(async () => {
    const data = await readJson(request, 1024);
    return json(optOut(database(), data, clientIp(request)));
  });
}
